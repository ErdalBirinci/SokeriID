export type Surface = "ink" | "paper";

export type TemplateId = "signal" | "rail" | "split" | "clarity";

export type AccentId = "coral" | "amber" | "azure" | "jade" | "plum";

export interface Contact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface Profile {
  fullName: string;
  birthday: string;
  bloodType: string;
  weight: string;

  alertTitle: string;
  alertBody: string;

  /** A second language for the block a stranger has to read. Empty by default. */
  altLanguage: string;
  alertTitleAlt: string;
  alertBodyAlt: string;

  basalName: string;
  basalDose: string;
  basalTime: string;

  bolusName: string;
  bolusDose: string;
  bolusNote: string;

  pump: string;
  cgm: string;

  allergies: string;
  otherMeds: string;
  conditions: string;

  contacts: Contact[];

  doctorName: string;
  doctorPhone: string;

  footerNote: string;
}

export interface Design {
  template: TemplateId;
  accent: AccentId;
  surface: Surface;

  /** 0–100: how much the wallpaper is darkened behind the text. */
  scrim: number;
  /** 0–30: background blur strength. */
  blur: number;
  /** 0.85–1.2: base typographic scale. */
  fontScale: number;

  clockSafe: boolean;
  showFooter: boolean;
  showGuides: boolean;
  /** A QR of the same record, for phones that cannot read a tag. */
  showQr: boolean;

  wallpaperSrc: string;
  wallpaperZoom: number;
  wallpaperX: number;
  wallpaperY: number;

  device: string;
  customWidth: number;
  customHeight: number;
}

export type TagId = "ntag213" | "ntag215" | "ntag216";

export interface NfcSettings {
  tag: TagId;
  includeClinical: boolean;
}

export interface AppState {
  profile: Profile;
  design: Design;
  nfc: NfcSettings;
}
