import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN, SAMPLE_PROFILE } from "../data/presets";
import type { Profile } from "../types";
import { renderMedicalCard } from "./card";

/**
 * jsdom has no 2D context, so the card is drawn against a recorder instead of a
 * real canvas. Text widths come from a per-class model of the UI font, fitted
 * to Chromium's measurements of the sample card's own strings (within 2%), so
 * lines break where the browser breaks them and the vertical budget the card
 * is laid out against is the one a reader actually sees.
 */
const ADVANCE: Record<string, number> = {
  space: 0.31,
  upper: 0.6,
  digit: 0.47,
  lower: 0.55,
  middle: 0.26,
  punct: 0.29,
  other: 0.31,
};

function classOf(ch: string): string {
  if (ch === " ") return "space";
  if (/[A-ZÇĞİÖŞÜ]/.test(ch)) return "upper";
  if (/[0-9]/.test(ch)) return "digit";
  if (/[a-zçğıöşü]/.test(ch)) return "lower";
  if (ch === "·") return "middle";
  if (".,:;?!".includes(ch)) return "punct";
  return "other";
}

interface Painted {
  text: string;
  x: number;
  y: number;
  size: number;
}

class RecordingContext {
  font = "10px sans-serif";
  letterSpacing = "0px";
  textAlign = "left";
  fillStyle: unknown = "";
  strokeStyle: unknown = "";
  lineWidth = 1;
  readonly painted: Painted[] = [];

  measureText(text: string): TextMetrics {
    const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 10);
    const weight = Number(/(?:^|\s)(\d{3})\s/.exec(`${this.font} `)?.[1] ?? 400);
    const tracking = Number.parseFloat(this.letterSpacing) || 0;
    let em = 0;
    for (const ch of text) em += ADVANCE[classOf(ch)];
    return {
      width: em * size * (1 + (weight - 500) * 0.0001) + tracking * text.length,
      actualBoundingBoxAscent: size * 0.74,
      actualBoundingBoxDescent: size * 0.22,
    } as TextMetrics;
  }

  fillText(text: string, x: number, y: number): void {
    const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 0);
    this.painted.push({ text, x, y, size });
  }

  /* Everything else the card asks of a context is painting, not geometry. */
  clearRect(): void {}
  fillRect(): void {}
  beginPath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  quadraticCurveTo(): void {}
  closePath(): void {}
  stroke(): void {}
  fill(): void {}
  clip(): void {}
  save(): void {}
  restore(): void {}
  translate(): void {}
  createLinearGradient() {
    return { addColorStop(): void {} };
  }
  createRadialGradient() {
    return { addColorStop(): void {} };
  }
}

function drawCard(profile: Profile): Painted[] {
  const ctx = new RecordingContext();
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  renderMedicalCard(canvas as unknown as HTMLCanvasElement, profile, DEFAULT_DESIGN);
  return ctx.painted;
}

describe("the wallet card's decision rows", () => {
  it("paints BASAL, BOLUS and DOCTOR even with a second language above them", () => {
    const painted = drawCard(SAMPLE_PROFILE);
    const texts = painted.map((p) => p.text);

    // Three rows are all a 638 px card has room for, and the second language
    // added a block above them: a row that no longer fits is dropped without a
    // word, so a reader would only notice it missing on the printed card.
    expect(texts).toContain("BASAL");
    expect(texts).toContain("BOLUS");
    expect(texts).toContain("DOCTOR");

    // Each label must carry its value, not an empty heading.
    expect(texts).toContain("Tresiba · 16 u at 22:00");
    expect(texts).toContain("Dr. Alice Whitfield · +1 415 555 0199");
    expect(texts.some((t) => t.startsWith("NovoRapid · 6 u per meal"))).toBe(true);

    // The rows are laid out downwards, in order, and stay above the footer rule.
    const labelY = (label: string) => painted.find((p) => p.text === label)!.y;
    expect(labelY("BASAL")).toBeLessThan(labelY("BOLUS"));
    expect(labelY("BOLUS")).toBeLessThan(labelY("DOCTOR"));
    const doctorValue = painted.find((p) => p.text.startsWith("Dr. Alice Whitfield"))!;
    expect(doctorValue.y).toBeLessThan(589);
  });

  it("gives the second language one line, leaving its body to the lock screen", () => {
    const painted = drawCard(SAMPLE_PROFILE);
    const alt = painted.filter((p) => p.text.includes("BİLİNCİN"));

    expect(alt).toHaveLength(1);
    expect(alt[0].text).toBe("Türkçe · BİLİNCİN KAPALIYSA İNSÜLİN VERME");
    // The translated body already cost the card a row once; it belongs on the
    // lock screen and the tag, where the block has room to grow.
    expect(painted.some((p) => p.text.includes("Şiddetli"))).toBe(false);
  });
});
