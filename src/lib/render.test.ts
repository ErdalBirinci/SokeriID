import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN, SAMPLE_PROFILE } from "../data/presets";
import { buildContent, contrastRatio, recordFacts, splitBarLines } from "./render";

describe("contrast", () => {
  it("returns the WCAG extremes", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 2);
  });

  it("matches the known ratio for mid grey on white", () => {
    expect(contrastRatio("#767676", "#FFFFFF")).toBeGreaterThan(4.4);
    expect(contrastRatio("#767676", "#FFFFFF")).toBeLessThan(4.6);
  });

  it("composites translucent text before measuring", () => {
    const solid = contrastRatio("rgba(255,255,255,1)", "#0A0A0A");
    const faded = contrastRatio("rgba(255,255,255,0.5)", "#0A0A0A");
    expect(faded).toBeLessThan(solid);
    expect(faded).toBeGreaterThan(1);
  });
});

describe("card content", () => {
  it("puts the rule first and keeps the record in reading order", () => {
    const content = buildContent(SAMPLE_PROFILE, DEFAULT_DESIGN);
    expect(content.alertTitle).toBe("NO INSULIN IF UNCONSCIOUS");
    expect(content.rows.map((r) => r.label)).toEqual(["BASAL", "BOLUS", "CGM", "DOCTOR"]);
    expect(content.contacts).toHaveLength(3);
  });

  it("falls back instead of rendering an empty card", () => {
    const content = buildContent(
      { ...SAMPLE_PROFILE, fullName: "  ", alertTitle: " " },
      DEFAULT_DESIGN,
    );
    expect(content.name).toBe("Your name");
    expect(content.alertTitle).toBe("NO INSULIN IF UNCONSCIOUS");
  });

  it("only carries a QR payload when the backup is switched on", () => {
    expect(buildContent(SAMPLE_PROFILE, DEFAULT_DESIGN).qr).toBe("");
    const withQr = buildContent(SAMPLE_PROFILE, { ...DEFAULT_DESIGN, showQr: true });
    expect(withQr.qr).toContain("Maya Ellison");
  });

  it("drops the footer line when it is switched off", () => {
    expect(buildContent(SAMPLE_PROFILE, { ...DEFAULT_DESIGN, showFooter: false }).footer).toBe("");
  });
});

describe("the second language", () => {
  it("carries the block when one is set, without touching its case", () => {
    const content = buildContent(
      {
        ...SAMPLE_PROFILE,
        altLanguage: "  Türkçe ",
        alertTitleAlt: " Bilincin kapalıysa insülin verme ",
        alertBodyAlt: "  Yardım çağır.  ",
      },
      DEFAULT_DESIGN,
    );
    // Uppercasing "i" would produce "I" in Turkish, so the case is the author's.
    expect(content.altLanguage).toBe("Türkçe");
    expect(content.alertTitleAlt).toBe("Bilincin kapalıysa insülin verme");
    expect(content.alertBodyAlt).toBe("Yardım çağır.");
  });

  it("leaves it empty when it is unfilled, so the first layout is unchanged", () => {
    const content = buildContent(
      { ...SAMPLE_PROFILE, altLanguage: "", alertTitleAlt: "", alertBodyAlt: "" },
      DEFAULT_DESIGN,
    );
    expect(content.altLanguage).toBe("");
    expect(content.alertTitleAlt).toBe("");
    expect(content.alertBodyAlt).toBe("");
  });

  it("is not part of the profile the app ships as a default", () => {
    expect(SAMPLE_PROFILE.alertTitleAlt.trim()).not.toBe("");
  });

  it("carries both headlines on the Split accent bar", () => {
    const withAlt = splitBarLines(buildContent(SAMPLE_PROFILE, DEFAULT_DESIGN));
    expect(withAlt).toEqual([
      "TYPE 1 DIABETES  ·  NO INSULIN IF UNCONSCIOUS",
      "Türkçe · BİLİNCİN KAPALIYSA İNSÜLİN VERME",
    ]);

    const withoutAlt = splitBarLines(
      buildContent(
        { ...SAMPLE_PROFILE, altLanguage: "", alertTitleAlt: "", alertBodyAlt: "" },
        DEFAULT_DESIGN,
      ),
    );
    expect(withoutAlt).toEqual(["TYPE 1 DIABETES  ·  NO INSULIN IF UNCONSCIOUS"]);
  });
});

describe("the review date", () => {
  it("travels with the record into every output", () => {
    expect(buildContent(SAMPLE_PROFILE, DEFAULT_DESIGN).reviewed).toBe("14 Nov 2026");
    expect(buildContent({ ...SAMPLE_PROFILE, reviewedAt: "" }, DEFAULT_DESIGN).reviewed).toBe("");
  });

  it("is in the words the canvas cannot show", () => {
    const facts = recordFacts(buildContent(SAMPLE_PROFILE, DEFAULT_DESIGN));
    expect(facts).toContain("Rule: NO INSULIN IF UNCONSCIOUS.");
    expect(facts).toContain("BASAL: Tresiba · 16 u at 22:00.");
    expect(facts).toContain("Contact: Nora Ellison, partner, +1 415 555 0142.");
    expect(facts).toContain("Reviewed 14 Nov 2026.");
  });

  it("stays out of those words when there is no date", () => {
    const facts = recordFacts(buildContent({ ...SAMPLE_PROFILE, reviewedAt: "" }, DEFAULT_DESIGN));
    expect(facts).not.toContain("Reviewed");
  });
});
