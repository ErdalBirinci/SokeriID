import { TAGS } from "../data/presets";
import type { NfcSettings, Profile } from "../types";
import { formatBirthday, formatReviewDate, joinNonEmpty } from "./format";

export interface Payload {
  text: string;
}

/* ------------------------------------------------------------------ *
 * Payload
 * ------------------------------------------------------------------ */

export interface NfcLine {
  key: string;
  /** What this line is, in words a person can weigh before writing the tag. */
  label: string;
  text: string;
}

export interface NfcPlan {
  text: string;
  included: NfcLine[];
  /** Lines that exist in the record but did not fit this tag. */
  dropped: NfcLine[];
  /** False when even the essential lines need a bigger tag. */
  coreFits: boolean;
  capacity: number;
}

/**
 * Fills the tag in priority order and stops at the first line that no longer
 * fits, so a bigger tag always contains everything a smaller one did. The plan
 * reports what was left out: someone reading a tag cannot tell what is missing.
 */
export function planNfcPayload(profile: Profile, nfc: NfcSettings): NfcPlan {
  const name = profile.fullName.trim() || "Unnamed";
  const capacity = TAGS.find((t) => t.id === nfc.tag)?.capacity ?? 504;

  const identity = joinNonEmpty([
    profile.bloodType.trim() ? `BLOOD ${profile.bloodType.trim()}` : "",
    profile.weight.trim(),
    profile.birthday ? `DOB ${formatBirthday(profile.birthday)}` : "",
  ]);

  const basal = joinNonEmpty(
    [profile.basalName, joinNonEmpty([profile.basalDose, profile.basalTime ? `at ${profile.basalTime}` : ""], " ")].filter(Boolean),
    " · ",
  );
  const bolus = joinNonEmpty([profile.bolusName, profile.bolusDose, profile.bolusNote], " · ");
  const doctor = joinNonEmpty([profile.doctorName, profile.doctorPhone], " ");
  const reviewed = profile.reviewedAt ? formatReviewDate(profile.reviewedAt) : "";

  const contacts = profile.contacts
    .filter((c) => c.name.trim() || c.phone.trim())
    .slice(0, 3)
    .map((c) =>
      `CONTACT: ${joinNonEmpty([joinNonEmpty([c.name, c.relation && `(${c.relation})`], " "), c.phone], " ")}`.trim(),
    );

  const core: NfcLine[] = [
    { key: "id", label: "Type 1 Diabetes", text: "SOKERIID · TYPE 1 DIABETES" },
    { key: "name", label: "Name", text: `NAME: ${name}` },
  ];
  if (identity) core.push({ key: "identity", label: "Blood type, weight, date of birth", text: identity });
  if (reviewed) core.push({ key: "reviewed", label: "Review date", text: `REVIEWED: ${reviewed}` });
  if (profile.alertTitle.trim())
    core.push({ key: "rule", label: "The rule", text: `!! ${profile.alertTitle.trim().toUpperCase()}` });
  if (profile.alertBody.trim())
    core.push({ key: "body", label: "What a helper should do", text: profile.alertBody.trim() });
  if (basal) core.push({ key: "basal", label: "Basal insulin", text: `BASAL: ${basal}` });
  if (bolus) core.push({ key: "bolus", label: "Bolus insulin", text: `BOLUS: ${bolus}` });
  contacts.slice(0, 2).forEach((text, index) =>
    core.push({ key: `contact${index + 1}`, label: `Emergency contact ${index + 1}`, text }),
  );

  // Optional lines, most decision-changing first: the tag is filled in this
  // order and stops at the first line that does not fit.
  const optional: NfcLine[] = [];
  // Someone who cannot read the first warning needs the second one more than
  // they need the allergy line, so this survives the smallest usable tag.
  if (profile.alertTitleAlt.trim())
    optional.push({ key: "rule-alt", label: "The rule in the second language", text: `!! ${profile.alertTitleAlt.trim()}` });
  if (profile.alertBodyAlt.trim())
    optional.push({ key: "body-alt", label: "What to do, in the second language", text: profile.alertBodyAlt.trim() });
  if (profile.allergies.trim())
    optional.push({ key: "allergies", label: "Allergies", text: `ALLERGIES: ${profile.allergies.trim()}` });
  if (doctor && nfc.includeClinical) optional.push({ key: "doctor", label: "Clinician", text: `DOCTOR: ${doctor}` });
  if (profile.cgm.trim()) optional.push({ key: "cgm", label: "CGM / sensor", text: `CGM: ${profile.cgm.trim()}` });
  if (profile.pump.trim()) optional.push({ key: "pump", label: "Pump", text: `PUMP: ${profile.pump.trim()}` });
  if (nfc.includeClinical && profile.otherMeds.trim())
    optional.push({ key: "other-meds", label: "Other medication", text: `OTHER MEDS: ${profile.otherMeds.trim()}` });
  if (nfc.includeClinical && profile.conditions.trim())
    optional.push({ key: "conditions", label: "Conditions", text: `CONDITION: ${profile.conditions.trim()}` });
  if (contacts[2]) optional.push({ key: "contact3", label: "Third emergency contact", text: contacts[2] });
  if (profile.footerNote.trim())
    optional.push({ key: "note", label: "Footer note", text: `NOTE: ${profile.footerNote.trim()}` });
  optional.push({
    key: "reminder",
    label: "Insulin reminder",
    text: "INSULIN IS FOR HIGHS. NEVER WHEN UNCONSCIOUS OR LOW.",
  });

  const included = [...core];
  for (const line of optional) {
    if (!fitsTag([...included, line].map((entry) => entry.text), capacity)) break;
    included.push(line);
  }

  return {
    text: included.map((line) => line.text).join("\n"),
    included,
    dropped: optional.slice(included.length - core.length),
    coreFits: fitsTag(core.map((line) => line.text), capacity),
    capacity,
  };
}

export function buildNfcPayload(profile: Profile, nfc: NfcSettings): Payload {
  return { text: planNfcPayload(profile, nfc).text };
}
/**
 * The QR is a backup for phones without NFC, so it carries the essentials and
 * stops there: every extra line makes the code denser and harder to scan.
 */
export function buildQrText(profile: Profile): string {
  const basal = joinNonEmpty([profile.basalName, profile.basalDose], " ");
  const bolus = joinNonEmpty([profile.bolusName, profile.bolusDose], " ");
  const phones = profile.contacts
    .filter((c) => c.phone.trim())
    .slice(0, 2)
    .map((c) => `${c.name.trim() || "Emergency contact"} ${c.phone.trim()}`);

  return [
    "SOKERIID · TYPE 1 DIABETES",
    profile.fullName.trim() || "Unnamed",
    profile.bloodType.trim() ? `Blood ${profile.bloodType.trim()}` : "",
    `!! ${profile.alertTitle.trim().toUpperCase() || "NO INSULIN IF UNCONSCIOUS"}`,
    profile.alertTitleAlt.trim() ? `!! ${profile.alertTitleAlt.trim()}` : "",
    basal ? `Basal: ${basal}` : "",
    bolus ? `Bolus: ${bolus}` : "",
    ...phones,
  ]
    .filter(Boolean)
    .join("\n");
}

function fitsTag(lines: string[], capacity: number): boolean {
  const textBytes = encoder.encode(lines.join("\n")).byteLength;
  const body = 7 + textBytes;
  const tlv = body > 254 ? 4 : 2;
  return tlv + body <= capacity;
}

/* ------------------------------------------------------------------ *
 * Byte accounting — NDEF framing is included so the estimate is honest
 * ------------------------------------------------------------------ */

export interface PayloadMetrics {
  total: number;
  capacity: number;
  ratio: number;
}

const encoder = new TextEncoder();

export function measurePayload(payload: Payload, nfc: NfcSettings): PayloadMetrics {
  const textBytes = encoder.encode(payload.text).byteLength;

  // header (1) + type length (1) + payload length (1) + type 'T' (1) + status (1) + lang 'en' (2)
  const body = 7 + textBytes;
  // NDEF TLV: type + length byte (2), plus a second length byte when long
  const tlv = body > 254 ? 4 : 2;
  const total = tlv + body;
  const capacity = TAGS.find((t) => t.id === nfc.tag)?.capacity ?? 504;

  return { total, capacity, ratio: total / capacity };
}

/* ------------------------------------------------------------------ *
 * Web NFC
 * ------------------------------------------------------------------ */

interface NdefRecordInit {
  recordType: string;
  lang?: string;
  encoding?: string;
  data: BufferSource | string;
}

interface NdefRecordLike {
  recordType: string;
  encoding?: string;
  lang?: string;
  data?: ArrayBuffer;
  toRecords?: () => NdefRecordLike[];
}

interface NdefReaderLike {
  write(
    message: { records: NdefRecordInit[] },
    options?: { overwrite?: boolean; signal?: AbortSignal },
  ): Promise<void>;
  scan(options?: { signal?: AbortSignal }): Promise<void>;
  onreading: ((event: { message: { records: NdefRecordLike[] } }) => void) | null;
  onreadingerror: ((event: Event) => void) | null;
}

type NdefReaderCtor = new () => NdefReaderLike;

function readerCtor(): NdefReaderCtor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as { NDEFReader?: NdefReaderCtor };
  return typeof scope.NDEFReader === "function" ? scope.NDEFReader : null;
}

export interface NfcSupport {
  supported: boolean;
  title: string;
  detail: string;
}

export function checkNfcSupport(): NfcSupport {
  if (typeof window === "undefined") {
    return { supported: false, title: "Unavailable", detail: "Web NFC needs a browser window." };
  }
  const secure = window.isSecureContext;
  if (!readerCtor()) {
    const isApple = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    return {
      supported: false,
      title: "This browser cannot write NFC tags",
      detail: isApple
        ? "iOS does not expose Web NFC to web apps, so no iPhone or iPad can write a tag from this page. Everything else still works — download the wallpaper and print the wallet card instead."
        : "Web NFC currently exists in Chrome and Edge on Android. On a desktop, open the studio on an Android phone to write a tag — your design and text can be saved and carried over.",
    };
  }
  if (!secure) {
    return {
      supported: false,
      title: "NFC needs a secure connection",
      detail: "Web NFC only runs on https:// or on http://localhost. Open the studio over a secure origin and try again.",
    };
  }
  return {
    supported: true,
    title: "Ready to write",
    detail: "Hold a standard NDEF tag (NTAG213/215/216) against the back of your phone when prompted.",
  };
}

export async function writeMedicalTag(
  payload: Payload,
  onStatus: (message: string) => void,
): Promise<void> {
  const Ctor = readerCtor();
  if (!Ctor) throw new Error("Web NFC is not available in this browser.");

  const records: NdefRecordInit[] = [
    {
      recordType: "text",
      lang: "en",
      encoding: "utf-8",
      data: encoder.encode(payload.text),
    },
  ];

  const reader = new Ctor();
  onStatus("Hold the tag flat against the back of your phone, near the camera…");
  await reader.write({ records }, { overwrite: true });
  onStatus("Written. Remove the tag, then run Verify to read it back.");
}

export async function readMedicalTag(
  timeoutMs: number,
  onStatus: (message: string) => void,
): Promise<Payload> {
  const Ctor = readerCtor();
  if (!Ctor) throw new Error("Web NFC is not available in this browser.");

  const reader = new Ctor();
  const controller = new AbortController();

  return new Promise<Payload>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reader.onreading = null;
      reader.onreadingerror = null;
      try {
        controller.abort();
      } catch {
        /* ignore */
      }
      fn();
    };
    const timer = window.setTimeout(() => {
      finish(() => reject(new Error("No tag was read before the timeout.")));
    }, timeoutMs);

    onStatus("Hold the tag against the back of your phone to read it back…");

    reader.onreading = (event) => {
      const records = event.message.records ?? [];
      let text = "";
      const walk = (list: NdefRecordLike[]) => {
        for (const record of list) {
          if (record.recordType === "text" && record.data) {
            const bytes = new Uint8Array(record.data);
            const langLength = bytes[0] & 0x3f;
            const body = bytes.slice(1 + langLength);
            text = new TextDecoder(record.encoding || "utf-8").decode(body);
          } else if (record.toRecords) {
            walk(record.toRecords());
          }
        }
      };
      walk(records);
      finish(() => resolve({ text }));
    };

    reader.onreadingerror = () => {
      finish(() => reject(new Error("The tag could not be decoded. It may not be NDEF formatted.")));
    };

    reader
      .scan({ signal: controller.signal })
      .catch((err: unknown) => {
        finish(() =>
          reject(err instanceof Error ? err : new Error("Could not start the NFC reader.")),
        );
      });
  });
}
