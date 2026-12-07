import { describe, expect, it } from "vitest";
import { monthsSince, reviewAgeLabel, reviewState } from "./freshness";

const now = new Date(Date.UTC(2026, 11, 7)); // 7 Dec 2026

describe("record freshness", () => {
  it("counts whole months and does not round a day up", () => {
    expect(monthsSince("2026-12-07", now)).toBe(0);
    expect(monthsSince("2026-11-14", now)).toBe(0);
    expect(monthsSince("2026-11-08", now)).toBe(0); // 29 days is not a month
    expect(monthsSince("2026-11-07", now)).toBe(1);
    expect(monthsSince("2025-12-07", now)).toBe(12);
  });

  it("calls a record stale only at the full year", () => {
    expect(reviewState("2026-11-14", now)).toBe("current");
    expect(reviewState("2025-12-08", now)).toBe("current");
    expect(reviewState("2025-12-07", now)).toBe("stale");
    expect(reviewState("2024-01-01", now)).toBe("stale");
  });

  it("says unset rather than guessing when there is no date", () => {
    expect(reviewState("", now)).toBe("unset");
    expect(reviewState("not a date", now)).toBe("unset");
    expect(reviewAgeLabel("", now)).toBe("Not reviewed yet");
  });

  it("labels the age the way the studio prints it", () => {
    expect(reviewAgeLabel("2026-12-01", now)).toBe("Reviewed this month");
    expect(reviewAgeLabel("2026-03-07", now)).toBe("9 months old");
    expect(reviewAgeLabel("2025-08-07", now)).toBe("1 year 4 mo old");
    expect(reviewAgeLabel("2025-12-07", now)).toBe("1 year old");
  });
});
