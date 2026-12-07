import type { AccentId, Design, NfcSettings, Profile, Surface, TagId, TemplateId } from "../types";
import { publicAsset } from "../lib/asset";

export const ACCENTS: Record<AccentId, { name: string; hex: string }> = {
  coral: { name: "Coral", hex: "#FF5A3C" },
  amber: { name: "Amber", hex: "#F0A215" },
  azure: { name: "Azure", hex: "#2F7DF6" },
  jade: { name: "Jade", hex: "#0FA37F" },
  plum: { name: "Plum", hex: "#8B5CF6" },
};

export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[];

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
  description: string;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "signal",
    name: "Signal",
    tagline: "One card, read in a glance",
    description:
      "A single frosted card resting at the bottom of the screen. The instruction, the insulin names and the phone numbers sit in one predictable place — the first thing an eye lands on.",
  },
  {
    id: "rail",
    name: "Rail",
    tagline: "A full-height panel on the left",
    description:
      "Keeps the middle of your photograph visible while the medical record runs top to bottom like a chart. Fits the longest lists of medication and contacts.",
  },
  {
    id: "split",
    name: "Split",
    tagline: "Warning up top, details below",
    description:
      "An accent bar under the clock states the rule in capitals, and a card at the bottom carries names and numbers. Two separated zones are hard to confuse.",
  },
  {
    id: "clarity",
    name: "Clarity",
    tagline: "No panels, only type",
    description:
      "The most faithful to your wallpaper: no glass, no boxes, just large type over a carefully darkened photograph with a single accent hairline.",
  },
];

export interface DevicePreset {
  id: string;
  name: string;
  w: number;
  h: number;
  group: "iPhone" | "Android" | "Custom";
}

export const DEVICES: DevicePreset[] = [
  { id: "iphone-16-pro-max", name: 'iPhone 16 Pro Max · 6.9"', w: 1320, h: 2868, group: "iPhone" },
  { id: "iphone-16-pro", name: 'iPhone 16 Pro · 6.3"', w: 1206, h: 2622, group: "iPhone" },
  { id: "iphone-15-pro", name: 'iPhone 15 / 14 Pro · 6.1"', w: 1179, h: 2556, group: "iPhone" },
  { id: "iphone-13", name: "iPhone 13 / 14 · 6.1\"", w: 1170, h: 2532, group: "iPhone" },
  { id: "iphone-se", name: 'iPhone SE · 4.7"', w: 750, h: 1334, group: "iPhone" },
  { id: "pixel-8-pro", name: 'Pixel 8 Pro · 6.7"', w: 1344, h: 2992, group: "Android" },
  { id: "pixel-8", name: 'Pixel 8 · 6.2"', w: 1080, h: 2400, group: "Android" },
  { id: "galaxy-s24", name: 'Galaxy S24 / S25 · 6.2"', w: 1080, h: 2340, group: "Android" },
  { id: "galaxy-ultra", name: 'Galaxy S24 Ultra · 6.8"', w: 1440, h: 3120, group: "Android" },
  { id: "custom", name: "Custom size…", w: 1080, h: 2400, group: "Custom" },
];

export function deviceById(id: string): DevicePreset {
  return DEVICES.find((d) => d.id === id) ?? DEVICES[2];
}

export function outputSize(design: Design): { width: number; height: number } {
  const preset = deviceById(design.device);
  if (preset.id === "custom") {
    return {
      width: Math.min(5000, Math.max(320, Math.round(design.customWidth) || 1080)),
      height: Math.min(5000, Math.max(320, Math.round(design.customHeight) || 2400)),
    };
  }
  return { width: preset.w, height: preset.h };
}

export const SURFACES: { id: Surface; name: string; note: string }[] = [
  { id: "ink", name: "Ink glass", note: "Dark panels, light type. Safest over bright photos." },
  { id: "paper", name: "Paper glass", note: "Light panels, dark type. Calmer in daylight." },
];

export const TAGS: { id: TagId; name: string; capacity: number; note: string }[] = [
  { id: "ntag213", name: "NTAG213", capacity: 144, note: "The sticker inside most cheap NFC tags." },
  { id: "ntag215", name: "NTAG215", capacity: 504, note: "The card-size tag usually sold as “NFC card”." },
  { id: "ntag216", name: "NTAG216", capacity: 888, note: "Room for the full record and then some." },
];

export const BLOOD_TYPES = ["A+", "A−", "B+", "B−", "AB+", "AB−", "0+", "0−", "Unknown"];

export const DEFAULT_PROFILE: Profile = {
  fullName: "",
  birthday: "",
  bloodType: "",
  weight: "",

  alertTitle: "NO INSULIN IF UNCONSCIOUS",
  alertBody:
    "Severe low? If I am awake and can swallow: 15 g fast sugar, recheck in 15 min. Call emergency services.",

  altLanguage: "",
  alertTitleAlt: "",
  alertBodyAlt: "",

  basalName: "",
  basalDose: "",
  basalTime: "",
  bolusName: "",
  bolusDose: "",
  bolusNote: "",
  pump: "",
  cgm: "",

  allergies: "",
  otherMeds: "",
  conditions: "",

  contacts: [],

  doctorName: "",
  doctorPhone: "",

  footerNote: "",

  reviewedAt: "",
};

export const DEFAULT_DESIGN: Design = {
  template: "signal",
  accent: "coral",
  surface: "ink",
  scrim: 62,
  blur: 0,
  fontScale: 1,
  clockSafe: true,
  showFooter: true,
  showGuides: false,
  showQr: false,
  wallpaperSrc: publicAsset("/wallpapers/dawn.jpg"),
  wallpaperZoom: 1,
  wallpaperX: 0,
  wallpaperY: 0,
  device: "iphone-15-pro",
  customWidth: 1080,
  customHeight: 2400,
};

export const DEFAULT_NFC: NfcSettings = {
  tag: "ntag215",
  includeClinical: true,
};

export const SAMPLE_PROFILE: Profile = {
  fullName: "Maya Ellison",
  birthday: "1994-06-08",
  bloodType: "A+",
  weight: "61 kg",

  alertTitle: "NO INSULIN IF UNCONSCIOUS",
  alertBody:
    "Severe low? If I am awake and can swallow: 15 g fast sugar, recheck in 15 min. Call emergency services.",

  altLanguage: "Türkçe",
  alertTitleAlt: "BİLİNCİN KAPALIYSA İNSÜLİN VERME",
  alertBodyAlt:
    "Şiddetli düşüş mü? Uyanıksan ve yutabiliyorsan: 15 g hızlı şeker, 15 dakikada bir ölçüm. Acil servisi ara.",

  basalName: "Tresiba",
  basalDose: "16 u",
  basalTime: "22:00",
  bolusName: "NovoRapid",
  bolusDose: "6 u per meal",
  bolusNote: "4 u if under 50 g carbs",
  pump: "",
  cgm: "Dexcom G7",

  allergies: "Penicillin",
  otherMeds: "Levothyroxine 50 µg",
  conditions: "Coeliac disease",

  contacts: [
    { id: "c1", name: "Nora Ellison", relation: "partner", phone: "+1 415 555 0142" },
    { id: "c2", name: "Sam Ellison", relation: "brother", phone: "+1 415 555 0173" },
    { id: "c3", name: "Ruth Adeyemi", relation: "flatmate", phone: "+1 415 555 0188" },
  ],

  doctorName: "Dr. Alice Whitfield",
  doctorPhone: "+1 415 555 0199",

  footerNote: "Type 1 since 2006 · insulin pump trained",

  reviewedAt: "2026-11-14",
};

export const WALLPAPERS = [
  { src: publicAsset("/wallpapers/dawn.jpg"), name: "Dawn" },
  { src: publicAsset("/wallpapers/dusk.jpg"), name: "Dusk" },
];
