import { ACCENTS, DEFAULT_DESIGN, DEFAULT_NFC, DEFAULT_PROFILE } from "../data/presets";
import type { AppState, Design, Drill, NfcSettings, Profile, SavedRecord } from "../types";
import { publicAsset } from "./asset";

const KEY = "sokeriid.state.v1";

export function initialState(): AppState {
  return {
    profile: { ...DEFAULT_PROFILE, contacts: [] },
    design: { ...DEFAULT_DESIGN },
    nfc: { ...DEFAULT_NFC },
    records: [],
    drill: null,
  };
}

function mergeDesign(value: unknown): Design {
  const d = (value ?? {}) as Partial<Design>;
  const accent = d.accent && d.accent in ACCENTS ? d.accent : DEFAULT_DESIGN.accent;
  return {
    ...DEFAULT_DESIGN,
    ...d,
    accent,
    wallpaperSrc:
      typeof d.wallpaperSrc === "string" && d.wallpaperSrc.startsWith("/")
        ? publicAsset(d.wallpaperSrc)
        : (d.wallpaperSrc ?? DEFAULT_DESIGN.wallpaperSrc),
    scrim: clamp(Number(d.scrim), 0, 100, DEFAULT_DESIGN.scrim),
    blur: clamp(Number(d.blur), 0, 30, DEFAULT_DESIGN.blur),
    fontScale: clamp(Number(d.fontScale), 0.85, 1.2, DEFAULT_DESIGN.fontScale),
    wallpaperZoom: clamp(Number(d.wallpaperZoom), 1, 2.4, 1),
    wallpaperX: clamp(Number(d.wallpaperX), -1, 1, 0),
    wallpaperY: clamp(Number(d.wallpaperY), -1, 1, 0),
    customWidth: clamp(Number(d.customWidth), 320, 5000, 1080),
    customHeight: clamp(Number(d.customHeight), 320, 5000, 2400),
    showQr: d.showQr === true,
  };
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function mergeProfile(value: unknown): Profile {
  const p = (value ?? {}) as Partial<Profile>;
  const contacts = Array.isArray(p.contacts) ? p.contacts.slice(0, 4) : [];
  return {
    ...DEFAULT_PROFILE,
    ...p,
    altLanguage: String(p.altLanguage ?? DEFAULT_PROFILE.altLanguage),
    reviewedAt: String(p.reviewedAt ?? DEFAULT_PROFILE.reviewedAt),
    alertTitleAlt: String(p.alertTitleAlt ?? DEFAULT_PROFILE.alertTitleAlt),
    alertBodyAlt: String(p.alertBodyAlt ?? DEFAULT_PROFILE.alertBodyAlt),
    contacts: contacts.map((c, i) => ({
      id: c?.id || `c${i}`,
      name: String(c?.name ?? ""),
      relation: String(c?.relation ?? ""),
      phone: String(c?.phone ?? ""),
    })),
  };
}

function mergeNfc(value: unknown): NfcSettings {
  const n = (value ?? {}) as Partial<NfcSettings>;
  return {
    ...DEFAULT_NFC,
    ...n,
    includeClinical: n.includeClinical !== false,
  };
}

function mergeRecords(value: unknown): SavedRecord[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 8)
    .filter((entry) => entry && typeof entry === "object")
    .map((entry, index) => {
      const record = entry as Partial<SavedRecord>;
      const profile = mergeProfile(record.profile);
      return {
        id: String(record.id || "r" + index),
        label: String(record.label || profile.fullName || "Untitled record"),
        profile,
      };
    });
}

function mergeDrill(value: unknown): Drill | null {
  if (!value || typeof value !== "object") return null;
  const drill = value as Partial<Drill>;
  if (drill.result !== "pass" && drill.result !== "needs-work") return null;
  return { at: String(drill.at ?? ""), result: drill.result };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    return parseState(raw);
  } catch {
    return initialState();
  }
}

/** A file you can keep, and restore on the phone that will write the tag. */
export function serializeState(state: AppState): string {
  return JSON.stringify(
    {
      app: "SokeriID",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      design: state.design,
      nfc: state.nfc,
      records: state.records,
      drill: state.drill,
    },
    null,
    2,
  );
}

/** Anything missing or wrong falls back to the defaults rather than failing. */
export function parseState(raw: string): AppState {
  const parsed = JSON.parse(raw) as Partial<AppState> | null;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("That file is not a SokeriID record.");
  }
  return {
    profile: mergeProfile(parsed.profile),
    design: mergeDesign(parsed.design),
    nfc: mergeNfc(parsed.nfc),
    records: mergeRecords(parsed.records),
    drill: mergeDrill(parsed.drill),
  };
}

export type SaveResult = "saved" | "full" | "error";

export function saveState(state: AppState): SaveResult {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return "saved";
  } catch (err) {
    if (err instanceof DOMException && (err.name === "QuotaExceededError" || err.code === 22)) {
      return "full";
    }
    return "error";
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Downscale an uploaded wallpaper so it stays small enough to persist and export quickly. */
export function importWallpaper(file: File, maxSide = 1800): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("That file is not an image."));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const longSide = Math.max(img.naturalWidth, img.naturalHeight);
        const scale = Math.min(1, maxSide / longSide);
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable.");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      } catch (err) {
        reject(err instanceof Error ? err : new Error("Could not read that image."));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode that image."));
    };
    img.src = url;
  });
}
