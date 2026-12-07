/** How long a record stays current before the studio asks you to look again. */
export const REVIEW_INTERVAL_MONTHS = 12;

/**
 * Whole months between a YYYY-MM-DD date and now, or null when the value is
 * not a date. A day later in the month than today has not been reached yet, so
 * the month it belongs to does not count.
 */
export function monthsSince(value: string, now = new Date()): number | null {
  if (!value) return null;
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [year, month, day] = parts;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const then = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(then.getTime())) return null;
  const months =
    (now.getUTCFullYear() - year) * 12 + (now.getUTCMonth() - (month - 1));
  return now.getUTCDate() < day ? months - 1 : months;
}

export type ReviewState = "unset" | "current" | "stale";

export function reviewState(value: string, now = new Date()): ReviewState {
  const months = monthsSince(value, now);
  if (months === null) return "unset";
  return months >= REVIEW_INTERVAL_MONTHS ? "stale" : "current";
}

/** "Reviewed this month", "9 months old", "1 year 3 mo old". */
export function reviewAgeLabel(value: string, now = new Date()): string {
  const months = monthsSince(value, now);
  if (months === null) return "Not reviewed yet";
  if (months <= 0) return "Reviewed this month";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} old`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} year${years === 1 ? "" : "s"}${rest ? ` ${rest} mo` : ""} old`;
}
