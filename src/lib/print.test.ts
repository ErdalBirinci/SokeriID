import { describe, expect, it } from "vitest";
import { MM, SCALE_BAR_MM, SCALE_BAR_PX, SHEET_DPI } from "./print";

describe("the print scale check", () => {
  it("draws a real 50 mm ruler at 300 dpi", () => {
    expect(SHEET_DPI).toBe(300);
    expect(SCALE_BAR_MM).toBe(50);
    expect(SCALE_BAR_PX).toBe(591);
    expect(SCALE_BAR_PX / MM).toBeCloseTo(50, 1);
  });
});
