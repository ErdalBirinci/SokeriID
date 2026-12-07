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

  /**
   * When this record was last checked against the prescription, as
   * YYYY-MM-DD. A static record nobody has looked at in a year carries a dose
   * nobody has confirmed.
   */
  reviewedAt: string;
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

/** Someone else's record, kept in this browser and swapped into the studio. */
export interface SavedRecord {
  id: string;
  label: string;
  profile: Profile;
}

export type DrillResult = "pass" | "needs-work";

/** The last time someone handed the locked phone to a stranger and watched. */
export interface Drill {
  at: string;
  result: DrillResult;
}

export interface AppState {
  profile: Profile;
  design: Design;
  nfc: NfcSettings;
  /** Records other than the active one; the active record lives in the profile. */
  records: SavedRecord[];
  drill: Drill | null;
}
