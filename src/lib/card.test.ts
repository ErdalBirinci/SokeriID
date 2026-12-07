import { describe, expect, it } from "vitest";
import { placeRows, rowHeadingY } from "./card";

/**
 * The sample card's left column, in the heights its own type produces:
 * the instruction title on one line, its body on three, the second language
 * on one, and each row laid out at 22 px with a 1.25 line height.
 */
const INSTRUCTION_HEIGHT = 24 * 1.16 + 6 + 18 * 1.3 * 3 + 8 + 13 * 1.2 + 32;
const ONE_LINE = 22 * 1.25;
const TWO_LINES = ONE_LINE * 2;
/** Three more body lines and the gap above them: what a translated body costs. */
const BODY = 6 + 18 * 1.3 * 3;

const rows = [
  { label: "BASAL", value: "Tresiba · 16 u at 22:00", h: ONE_LINE },
  { label: "BOLUS", value: "NovoRapid · 6 u per meal", h: TWO_LINES },
  { label: "DOCTOR", value: "Dr. Alice Whitfield · +1 415 555 0199", h: ONE_LINE },
];

describe("the wallet card's decision rows", () => {
  it("keeps all three rows above the footer rule", () => {
    const { placed, dropped } = placeRows(rows, rowHeadingY(INSTRUCTION_HEIGHT));

    expect(placed.map((row) => row.label)).toEqual(["BASAL", "BOLUS", "DOCTOR"]);
    expect(dropped).toEqual([]);
    // Stacked downwards, one gap apart, and the last row clears the rule.
    expect(placed[1].y).toBe(placed[0].y + placed[0].h + 8);
    expect(placed[2].y + placed[2].h).toBeLessThanOrEqual(589);
  });

  it("hands back the rows a taller instruction panel pushes off the card", () => {
    // This is what the card looked like when the translated body came along:
    // the last row silently vanished, and only a look at the printed card found it.
    const { placed, dropped } = placeRows(
      rows,
      rowHeadingY(INSTRUCTION_HEIGHT + BODY),
    );

    expect(placed.map((row) => row.label)).toEqual(["BASAL"]);
    expect(dropped.map((row) => row.label)).toEqual(["BOLUS", "DOCTOR"]);
  });
});
