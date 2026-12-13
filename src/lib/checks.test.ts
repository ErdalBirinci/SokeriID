import { describe, expect, it } from "vitest";
import { SAMPLE_PROFILE } from "../data/presets";
import { exportReadiness, recordWarnings } from "./checks";

const now = new Date(Date.UTC(2026, 11, 7));
const keys = (profile: typeof SAMPLE_PROFILE) => recordWarnings(profile, now).map((w) => w.key);

describe("record contradictions", () => {
  it("stays quiet on a complete, current record", () => {
    expect(recordWarnings(SAMPLE_PROFILE, now)).toEqual([]);
  });

  it("wants one instruction, not a blank screen", () => {
    expect(keys({ ...SAMPLE_PROFILE, alertTitle: "", alertBody: "" })).toContain("no-rule");
    expect(keys({ ...SAMPLE_PROFILE, alertTitle: "", alertBody: "Call 112." })).toContain("no-headline");
    expect(keys({ ...SAMPLE_PROFILE, alertBody: "" })).toContain("no-body");
  });

  it("counts a phone number, not a name", () => {
    const profile = {
      ...SAMPLE_PROFILE,
      contacts: SAMPLE_PROFILE.contacts.map((c) => ({ ...c, phone: "" })),
    };
    expect(keys(profile)).toContain("no-phone");
    expect(keys(profile)).toContain("contact-no-phone");
  });

  it("catches half-written insulin lines", () => {
    expect(keys({ ...SAMPLE_PROFILE, basalName: "", basalDose: "" })).not.toContain("basal-incomplete");
    expect(keys({ ...SAMPLE_PROFILE, basalName: "" })).toContain("basal-incomplete");
    expect(keys({ ...SAMPLE_PROFILE, basalDose: "" })).toContain("basal-incomplete");
    expect(keys({ ...SAMPLE_PROFILE, bolusName: "" })).toContain("bolus-incomplete");
  });

  it("catches a clinician number with nobody attached", () => {
    expect(keys({ ...SAMPLE_PROFILE, doctorName: "" })).toContain("doctor-incomplete");
  });

  it("catches a second language that is only a label, or only text", () => {
    expect(
      keys({ ...SAMPLE_PROFILE, alertTitleAlt: "", alertBodyAlt: "" }),
    ).toContain("alt-empty");
    expect(keys({ ...SAMPLE_PROFILE, altLanguage: "" })).toContain("alt-unlabelled");
  });

  it("refuses a review date that has not happened", () => {
    expect(keys({ ...SAMPLE_PROFILE, reviewedAt: "2027-03-01" })).toContain("review-future");
    expect(keys({ ...SAMPLE_PROFILE, reviewedAt: "" })).not.toContain("review-future");
  });
});

describe("export readiness", () => {
  it("blocks an empty record and names every gap", () => {
    expect(exportReadiness({ ...SAMPLE_PROFILE, fullName: "", contacts: [] })).toEqual({
      ready: false,
      missing: ["name", "phone"],
    });
  });

  it("blocks a name without a reachable phone", () => {
    expect(
      exportReadiness({ ...SAMPLE_PROFILE, contacts: [{ id: "c1", name: "Nora", relation: "partner", phone: "" }] }),
    ).toEqual({ ready: false, missing: ["phone"] });
  });

  it("allows a name and one usable phone number", () => {
    expect(
      exportReadiness({
        ...SAMPLE_PROFILE,
        contacts: [{ id: "c1", name: "Nora", relation: "partner", phone: "+1 415 555 0142" }],
      }),
    ).toEqual({ ready: true, missing: [] });
  });
});
