const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** 1994-06-08 → "8 Jun 1994". Returns "" for anything unparseable. */
export function formatBirthday(value: string): string {
  if (!value) return "";
  const parts = value.split("-");
  if (parts.length !== 3) return value;
  const [y, m, d] = parts;
  const month = MONTHS[Number(m) - 1];
  if (!month || !Number(d) || !Number(y)) return value;
  return `${Number(d)} ${month} ${y}`;
}

/** A review date (YYYY-MM-DD) the way it is printed: "7 Dec 2026". */
export function formatReviewDate(value: string): string {
  return formatBirthday(value);
}

export function joinNonEmpty(parts: (string | false | undefined | null)[], separator = " · "): string {
  return parts
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean)
    .join(separator);
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} kB`;
}

export function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "sokeriid"
  );
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}
