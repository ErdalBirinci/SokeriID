import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_PROFILE } from "../data/presets";

const root = process.cwd();
const css = readFileSync(join(root, "src/styles/index.css"), "utf8");

const faces = [...css.matchAll(/@font-face\s*\{([\s\S]*?)\}/g)].map((match) => match[1]);
const inter = faces.filter((block) => block.includes('font-family: "Inter"'));
if (inter.length === 0) throw new Error("no Inter @font-face found in index.css");

/** "U+0100-02BA, U+0304" -> [[256, 698], [772, 772]] */
function ranges(block: string): [number, number][] {
  const line = block.match(/unicode-range:\s*([^;]+);/);
  if (!line) return [];
  return line[1].split(",").map((part) => {
    const text = part.trim().replace(/^U\+/i, "");
    const [start, end] = text.split("-");
    const from = Number.parseInt(start, 16);
    return [from, end ? Number.parseInt(end, 16) : from] as [number, number];
  });
}

const covered = (code: number) =>
  inter.some((block) => ranges(block).some(([from, to]) => code >= from && code <= to));

describe("Turkish glyph coverage", () => {
  it("covers the letters the Turkish alphabet adds", () => {
    const missing = [..."ĞğİıŞşÇçÖöÜü"].filter((char) => !covered(char.codePointAt(0)!));
    expect(missing).toEqual([]);
  });

  it("covers every non-ASCII letter the sample record actually prints", () => {
    const text = [
      SAMPLE_PROFILE.altLanguage,
      SAMPLE_PROFILE.alertTitleAlt,
      SAMPLE_PROFILE.alertBodyAlt,
      SAMPLE_PROFILE.footerNote,
    ].join(" ");
    const missing = [...new Set([...text])].filter(
      (char) => char.codePointAt(0)! > 0x7f && !covered(char.codePointAt(0)!),
    );
    expect(missing).toEqual([]);
  });

  it("ships the files the Inter faces point at", () => {
    expect(css).toContain('/fonts/inter-latin-ext.woff2');
    expect(existsSync(join(root, "public/fonts/inter-latin.woff2"))).toBe(true);
    expect(existsSync(join(root, "public/fonts/inter-latin-ext.woff2"))).toBe(true);
  });
});
