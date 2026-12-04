/**
 * Recapture the README screenshots.
 *
 * Run the dev server first (`npm run dev`), then this script. It drives an
 * installed Chrome or Edge headless over the DevTools protocol instead of the
 * app's own browser panel: the panel draws a badge over the page corner, and
 * every screenshot taken through it carries that badge into the README.
 *
 *   npm run dev
 *   node scripts/docs-shots.mjs
 *
 * Environment:
 *   SHOTS_BASE   where the dev server is (default http://127.0.0.1:5173)
 *   CHROME_PATH  browser binary, if it is not in a usual place
 *   SHOTS_OUT    output directory (default docs/screenshots)
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.SHOTS_BASE ?? "http://127.0.0.1:5173";
const OUT = process.env.SHOTS_OUT ?? "docs/screenshots";
const W = 1200;
const H = 860;
const PHONE = { width: 390, height: 844 };

function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
        ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
        : ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error("no Chrome found — set CHROME_PATH to the browser binary");
  }
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const profile = mkdtempSync(join(tmpdir(), "sokeriid-shots-"));
const chrome = spawn(
  findBrowser(),
  [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    `--window-size=${W},${H}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let ws;
try {
  // Chrome writes the port it picked into the profile directory.
  const portFile = join(profile, "DevToolsActivePort");
  let port;
  for (let i = 0; i < 120 && !port; i++) {
    await sleep(250);
    if (existsSync(portFile)) port = readFileSync(portFile, "utf8").split("\n")[0].trim();
  }
  if (!port) throw new Error("chrome did not open a debugging port");

  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  ws = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map();
  let nextId = 1;
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
    else entry.resolve(message.result);
  });
  await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);

  async function evaluate(expression, awaitPromise = false) {
    const result = await send(
      "Runtime.evaluate",
      { expression, awaitPromise, returnByValue: true },
      sessionId,
    );
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? "evaluate failed");
    }
    return result.result.value;
  }

  async function load({ width, height, mobile, path, prepare, scrollTo }) {
    await send(
      "Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height },
      sessionId,
    );
    await send("Page.navigate", { url: BASE + path }, sessionId);
    for (let i = 0; i < 100; i++) {
      await sleep(120);
      if ((await evaluate("document.readyState")) === "complete") break;
    }
    await evaluate(
      "document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))",
      true,
    );
    await sleep(500);
    if (prepare) {
      await evaluate(prepare, true);
      // The confirmation toast sits over the page for a few seconds; a screenshot
      // with it in frame would ship the evidence of a click, not the app.
      for (let i = 0; i < 40; i++) {
        await sleep(250);
        const showing = await evaluate(
          `!![...document.querySelectorAll("div, span, p")].find((el) => el.children.length === 0 && el.textContent.includes("Example record loaded"))`,
        );
        if (!showing) break;
      }
    }
    if (scrollTo) {
      // The page scrolls smoothly, which is a race against any screenshot.
      await evaluate(`document.documentElement.style.scrollBehavior = "auto"`);
      for (let i = 0; i < 4; i++) {
        await evaluate(
          `(() => { const el = document.querySelector(${JSON.stringify(scrollTo)}); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: "instant" }); })()`,
        );
        await sleep(350);
        const top = await evaluate(
          `Math.round(document.querySelector(${JSON.stringify(scrollTo)}).getBoundingClientRect().top)`,
        );
        if (Math.abs(top - 130) < 4) return;
        if (i === 3) throw new Error(`could not settle ${scrollTo} at the top (top=${top})`);
      }
    }
  }

  async function capture(name, clip) {
    const shot = await send(
      "Page.captureScreenshot",
      clip
        ? { format: "png", captureBeyondViewport: true, clip: { ...clip, scale: 1 } }
        : { format: "png" },
      sessionId,
    );
    const png = Buffer.from(shot.data, "base64");
    writeFileSync(join(OUT, name), png);
    console.log(`${name} ${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);
  }

  const loadExample = `(async () => {
    const button = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Load example"));
    if (!button) throw new Error("no Load example button — is the dev server on " + ${JSON.stringify(BASE)} + "?");
    button.click();
    return true;
  })()`;

  const span = (from, to) =>
    evaluate(
      `(() => { const a = document.querySelector(${JSON.stringify(from)}), b = document.querySelector(${JSON.stringify(to)}); return { top: a.getBoundingClientRect().top + scrollY, bottom: b.getBoundingClientRect().bottom + scrollY }; })()`,
    );

  await load({ width: W, height: H, mobile: false, path: "/" });
  await capture("landing.png");

  await load({ width: W, height: H, mobile: false, path: "/studio", prepare: loadExample });
  await capture("studio.png");

  await load({
    width: W,
    height: H,
    mobile: false,
    path: "/studio",
    prepare: loadExample,
    scrollTo: "#export",
  });
  await capture("studio-export.png");

  // The legal page in two parts: the top with its header, then the record,
  // privacy, tag and accessibility sections — clipped from the document, since
  // the header there is not sticky and would not appear in a scrolled shot.
  await load({ width: W, height: H, mobile: false, path: "/legal" });
  const top = await span("#status", "#emergency");
  await capture("legal.png", { x: 0, y: 0, width: W, height: Math.ceil(top.bottom) + 1 });

  const middle = await span("#data", "#accessibility");
  await capture("legal-details.png", {
    x: 0,
    y: Math.floor(middle.top),
    width: W,
    height: Math.ceil(middle.bottom - middle.top),
  });

  await load({
    width: PHONE.width,
    height: PHONE.height,
    mobile: true,
    path: "/studio",
    prepare: loadExample,
  });
  await capture("mobile.png");

  console.log("done");
} finally {
  ws?.close();
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
