import { describe, expect, it } from "vitest";
import { SAMPLE_PROFILE, TAGS } from "../data/presets";
import { buildNfcPayload, buildQrText, measurePayload, planNfcPayload } from "./nfc";
import type { NfcSettings, TagId } from "../types";

const settings = (tag: TagId, includeClinical = true): NfcSettings => ({ tag, includeClinical });

describe("payload fitting", () => {
  it("fits every tag that can hold the record at all", () => {
    for (const tag of TAGS.filter((t) => t.id !== "ntag213")) {
      for (const clinical of [true, false]) {
        const payload = buildNfcPayload(SAMPLE_PROFILE, settings(tag.id, clinical));
        expect(measurePayload(payload, settings(tag.id, clinical)).total).toBeLessThanOrEqual(
          tag.capacity,
        );
      }
    }
  });

  it("reports NTAG213 as too small instead of silently overflowing", () => {
    const payload = buildNfcPayload(SAMPLE_PROFILE, settings("ntag213"));
    const metrics = measurePayload(payload, settings("ntag213"));
    expect(metrics.total).toBeGreaterThan(metrics.capacity);
  });

  it("always keeps the core: the rule and two contacts", () => {
    const text = buildNfcPayload(SAMPLE_PROFILE, settings("ntag215")).text;
    expect(text).toContain("NO INSULIN IF UNCONSCIOUS");
    expect(text).toContain("Nora Ellison");
    expect(text).toContain("Sam Ellison");
    expect(text.indexOf("Nora Ellison")).toBeLessThan(text.indexOf("Sam Ellison"));
  });

  it("fills a bigger tag with everything the smaller one held", () => {
    const small = buildNfcPayload(SAMPLE_PROFILE, settings("ntag215")).text.split("\n");
    const large = buildNfcPayload(SAMPLE_PROFILE, settings("ntag216")).text.split("\n");
    expect(large.slice(0, small.length)).toEqual(small);
    expect(large.length).toBeGreaterThan(small.length);
  });

  it("drops clinical detail when it is switched off, but never an allergy", () => {
    const text = buildNfcPayload(SAMPLE_PROFILE, settings("ntag216", false)).text;
    expect(text).not.toContain("DOCTOR:");
    expect(text).not.toContain("CONDITION:");
    expect(text).not.toContain("OTHER MEDS:");
    expect(text).toContain("ALLERGIES: Penicillin");
    expect(text).toContain("BASAL");
  });

  it("counts NDEF framing, not just the characters", () => {
    const metrics = measurePayload({ text: "abc" }, settings("ntag215"));
    // TLV (2) + record header (1) + type length (1) + payload length (1)
    // + 'T' (1) + status (1) + language "en" (2) + three bytes of text
    expect(metrics.total).toBe(2 + 1 + 1 + 1 + 1 + 1 + 2 + 3);
    expect(metrics.capacity).toBe(504);
  });
});

describe("QR backup", () => {
  it("stays short enough to scan at card size", () => {
    const text = buildQrText(SAMPLE_PROFILE);
    expect(new TextEncoder().encode(text).byteLength).toBeLessThan(240);
    expect(text).toContain("Maya Ellison");
    expect(text).toContain("NO INSULIN IF UNCONSCIOUS");
    expect(text).toContain("+1 415 555 0142");
  });

  it("keeps only the first two phone numbers", () => {
    const text = buildQrText(SAMPLE_PROFILE);
    expect(text).not.toContain("+1 415 555 0188");
  });
});

describe("the second warning on a tag", () => {
  const profile = {
    ...SAMPLE_PROFILE,
    altLanguage: "Türkçe",
    alertTitleAlt: "Bilincin kapalıysa insülin verme",
    alertBodyAlt: "Yardım çağır.",
  };

  it("follows the first warning and still fits the tags that can hold the record", () => {
    for (const tag of TAGS.filter((t) => t.id !== "ntag213")) {
      const payload = buildNfcPayload(profile, settings(tag.id));
      expect(payload.text).toContain("Bilincin kapalıysa insülin verme");
      expect(measurePayload(payload, settings(tag.id)).total).toBeLessThanOrEqual(tag.capacity);
    }
  });

  it("is optional: a tag too small for the whole record still never overflows", () => {
    const payload = buildNfcPayload(profile, settings("ntag213"));
    const metrics = measurePayload(payload, settings("ntag213"));
    // The smallest tag cannot hold the whole record, second warning or not.
    expect(metrics.total).toBeGreaterThan(metrics.capacity);
    // An optional line is dropped whole; a line is never cut in half.
    const kept = payload.text.split("\n");
    expect(kept.every((line) => line.trim().length > 0)).toBe(true);
    expect(kept.length).toBeLessThan(
      buildNfcPayload(profile, settings("ntag216")).text.split("\n").length,
    );
  });

  it("puts the second headline in the QR backup only when it is set", () => {
    expect(buildQrText(profile)).toContain("!! Bilincin kapalıysa insülin verme");
    const without = buildQrText({ ...SAMPLE_PROFILE, alertTitleAlt: "" });
    expect(without).not.toContain("!! \n");
  });
});

describe("the optional queue", () => {
  it("drops the tail, never a line in the middle, so a bigger tag is a superset", () => {
    const small = buildNfcPayload(SAMPLE_PROFILE, settings("ntag215")).text.split("\n");
    const large = buildNfcPayload(SAMPLE_PROFILE, settings("ntag216")).text.split("\n");
    expect(large.slice(0, small.length)).toEqual(small);
  });
});

describe("what the tag leaves out", () => {
  it("partitions the record into written and left-out lines", () => {
    const plan = planNfcPayload(SAMPLE_PROFILE, settings("ntag215"));
    expect(plan.text.split("\n")).toEqual(plan.included.map((line) => line.text));
    const large = planNfcPayload(SAMPLE_PROFILE, settings("ntag216"));
    expect(plan.included.length + plan.dropped.length).toBe(
      large.included.length + large.dropped.length,
    );
    expect(plan.coreFits).toBe(true);
    expect(planNfcPayload(SAMPLE_PROFILE, settings("ntag213")).coreFits).toBe(false);
  });

  it("never lists a dropped line among the ones it wrote", () => {
    const plan = planNfcPayload(SAMPLE_PROFILE, settings("ntag215"));
    expect(plan.dropped.length).toBeGreaterThan(0);
    for (const line of plan.dropped) expect(plan.text).not.toContain(line.text);
  });

  it("carries the review date on the tag", () => {
    expect(buildNfcPayload(SAMPLE_PROFILE, settings("ntag216")).text).toContain(
      "REVIEWED: 14 Nov 2026",
    );
  });
});
