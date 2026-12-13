import type { Profile } from "../types";
import { monthsSince } from "./freshness";

export interface RecordWarning {
  key: string;
  tone: "warn" | "info";
  /** Written as the sentence the studio shows, not as a code. */
  text: string;
}

const digits = (value: string) => value.replace(/\D/g, "").length;

export interface ExportReadiness {
  ready: boolean;
  /** The field that blocks an export, in the order a person fills them. */
  missing: Array<"name" | "phone">;
}

/**
 * A wallpaper with no name and no reachable person is a picture of a form, not
 * an emergency record. Nothing leaves the studio until both exist.
 */
export function exportReadiness(profile: Profile): ExportReadiness {
  const missing: ExportReadiness["missing"] = [];
  if (!profile.fullName.trim()) missing.push("name");
  if (!profile.contacts.some((contact) => digits(contact.phone) >= 6)) missing.push("phone");
  return { ready: missing.length === 0, missing };
}

/**
 * Contradictions and gaps inside one record. Nothing here judges the medical
 * content: these are the cases where the record says two things that cannot
 * both be true, or promises something the card cannot deliver.
 */
export function recordWarnings(profile: Profile, now = new Date()): RecordWarning[] {
  const out: RecordWarning[] = [];
  const rule = profile.alertTitle.trim();
  const body = profile.alertBody.trim();

  if (!rule && !body) {
    out.push({
      key: "no-rule",
      tone: "warn",
      text: "There is no headline rule. The lock screen exists for one instruction; without it a stranger has to guess.",
    });
  } else if (!rule) {
    out.push({
      key: "no-headline",
      tone: "warn",
      text: "The instructions have no headline. In a hurry, the first line is the only line that gets read.",
    });
  } else if (!body) {
    out.push({
      key: "no-body",
      tone: "warn",
      text: "The headline has nothing under it. Say what a helper should do next.",
    });
  }

  const named = profile.contacts.filter((c) => c.name.trim());
  if (!profile.contacts.some((c) => digits(c.phone) >= 6)) {
    out.push({
      key: "no-phone",
      tone: "warn",
      text: "No emergency contact has a phone number. The card tells a stranger to call someone they cannot reach.",
    });
  }
  if (named.some((c) => digits(c.phone) < 6)) {
    out.push({
      key: "contact-no-phone",
      tone: "info",
      text: "A named contact has no usable phone number.",
    });
  }

  const basalName = profile.basalName.trim();
  const basalDose = profile.basalDose.trim();
  if (Boolean(basalName) !== Boolean(basalDose)) {
    out.push({
      key: "basal-incomplete",
      tone: "warn",
      text: "Basal insulin has a name or a dose but not both, so the line cannot be acted on.",
    });
  }

  if (profile.bolusDose.trim() && !profile.bolusName.trim()) {
    out.push({
      key: "bolus-incomplete",
      tone: "warn",
      text: "Bolus insulin has a dose but no insulin named next to it.",
    });
  }

  if (profile.doctorPhone.trim() && !profile.doctorName.trim()) {
    out.push({
      key: "doctor-incomplete",
      tone: "info",
      text: "A clinician number is set without a name.",
    });
  }

  const altLabel = profile.altLanguage.trim();
  const altTitle = profile.alertTitleAlt.trim();
  const altBody = profile.alertBodyAlt.trim();
  if (altLabel && !altTitle && !altBody) {
    out.push({
      key: "alt-empty",
      tone: "warn",
      text: "A second language is named but nothing is written in it.",
    });
  }
  if (!altLabel && (altTitle || altBody)) {
    out.push({
      key: "alt-unlabelled",
      tone: "info",
      text: "The second warning has no language label, so a reader cannot tell what they are reading.",
    });
  }

  const months = monthsSince(profile.reviewedAt, now);
  if (months !== null && months < 0) {
    out.push({
      key: "review-future",
      tone: "warn",
      text: "The review date is in the future. Date it when you actually last checked the record.",
    });
  }

  return out;
}
