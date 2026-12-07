import { ACCENTS } from "../data/presets";
import type { Design, Profile, Surface } from "../types";
import { formatBirthday, formatReviewDate, joinNonEmpty } from "./format";
import { buildQrText } from "./nfc";
import { drawQr } from "./qr";

export const FONT_STACK = '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

export interface Palette {
  ink: string;
  soft: string;
  muted: string;
  panel: string;
  panelBorder: string;
  highlight: string;
  accent: string;
  accentText: string;
  onAccent: string;
}

const BASE_PALETTES: Record<Surface, Omit<Palette, "accent" | "accentText" | "onAccent">> = {
  ink: {
    ink: "#F9F6F0",
    soft: "rgba(249,246,240,0.9)",
    muted: "rgba(249,246,240,0.8)",
    panel: "rgba(9,12,16,0.62)",
    panelBorder: "rgba(255,255,255,0.2)",
    highlight: "rgba(255,255,255,0.1)",
  },
  paper: {
    ink: "#12161B",
    soft: "rgba(18,22,27,0.84)",
    muted: "rgba(18,22,27,0.64)",
    panel: "rgba(252,250,246,0.80)",
    panelBorder: "rgba(18,22,27,0.14)",
    highlight: "rgba(255,255,255,0.55)",
  },
};

export function alpha(hex: string, a: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a))})`;
}

export function mix(hex: string, target: string, amount: number): string {
  const parse = (value: string) => {
    const clean = value.replace("#", "");
    const full =
      clean.length === 3
        ? clean
            .split("")
            .map((c) => c + c)
            .join("")
        : clean;
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
    ];
  };
  const a = parse(hex);
  const b = parse(target);
  const blended = a.map((channel, index) =>
    Math.round(channel * (1 - amount) + b[index] * amount),
  );
  return `#${blended.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function readableOn(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return l > 0.62 ? "#12161B" : "#FFFFFF";
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
): void {
  const [tl, tr, br, bl] = typeof r === "number" ? [r, r, r, r] : r;
  const max = Math.min(w, h) / 2;
  const c = [Math.min(tl, max), Math.min(tr, max), Math.min(br, max), Math.min(bl, max)];
  ctx.beginPath();
  ctx.moveTo(x + c[0], y);
  ctx.lineTo(x + w - c[1], y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + c[1]);
  ctx.lineTo(x + w, y + h - c[2]);
  ctx.quadraticCurveTo(x + w, y + h, x + w - c[2], y + h);
  ctx.lineTo(x + c[3], y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - c[3]);
  ctx.lineTo(x, y + c[0]);
  ctx.quadraticCurveTo(x, y, x + c[0], y);
  ctx.closePath();
}

export function applyFont(
  ctx: Ctx,
  size: number,
  weight = 400,
  family = FONT_STACK,
  italic = false,
  tracking = 0,
): void {
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
  try {
    ctx.letterSpacing = tracking ? `${tracking}px` : "0px";
  } catch {
    /* older engines simply ignore tracking */
  }
}

function wrapText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth || current.length === 0) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function truncate(ctx: Ctx, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

export interface Item {
  h: number;
  draw(y: number): void;
}

export function gapItem(h: number): Item {
  return { h, draw: () => {} };
}

export function stack(items: Item[]): Item {
  const h = items.reduce((sum, item) => sum + item.h, 0);
  return {
    h,
    draw(y: number) {
      let cy = y;
      for (const item of items) {
        item.draw(cy);
        cy += item.h;
      }
    },
  };
}

export interface TextOpts {
  x?: number;
  maxWidth: number;
  size: number;
  weight?: number;
  color: string;
  lineHeight?: number;
  maxLines?: number;
  align?: "left" | "right" | "center";
  italic?: boolean;
  tracking?: number;
  family?: string;
}

export function textItem(ctx: Ctx, text: string, o: TextOpts): Item {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return { h: 0, draw: () => {} };
  const weight = o.weight ?? 400;
  const lh = o.lineHeight ?? 1.25;
  const tracking = o.tracking ?? 0;
  const size = o.size;

  applyFont(ctx, size, weight, o.family, o.italic, tracking);
  let lines = wrapText(ctx, clean, o.maxWidth);
  const maxLines = o.maxLines ?? 99;
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[lines.length - 1] = truncate(ctx, lines[lines.length - 1], o.maxWidth);
  }

  const metrics = ctx.measureText("Hp");
  const asc = metrics.actualBoundingBoxAscent || size * 0.74;
  const desc = metrics.actualBoundingBoxDescent || size * 0.22;
  const lineH = size * lh;
  const baseline = Math.max(0, (lineH - (asc + desc)) / 2 + asc);
  const h = lineH * lines.length;

  const x = o.x ?? 0;
  const alignX =
    o.align === "right" ? x + o.maxWidth : o.align === "center" ? x + o.maxWidth / 2 : x;

  return {
    h,
    draw(y: number) {
      applyFont(ctx, size, weight, o.family, o.italic, tracking);
      ctx.fillStyle = o.color;
      ctx.textAlign = o.align ?? "left";
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], alignX, y + i * lineH + baseline);
      }
      ctx.textAlign = "left";
    },
  };
}

/** Shrinks a single-line label until it fits the given width. */
export function fittedLine(
  ctx: Ctx,
  text: string,
  o: Omit<TextOpts, "maxLines" | "lineHeight"> & { minSize?: number },
): Item {
  const min = o.minSize ?? o.size * 0.55;
  let size = o.size;
  applyFont(ctx, size, o.weight, o.family, o.italic, o.tracking);
  while (size > min && ctx.measureText(text).width > o.maxWidth) {
    size *= 0.95;
    applyFont(ctx, size, o.weight, o.family, o.italic, o.tracking);
  }
  return textItem(ctx, text, { ...o, size, lineHeight: 1.2, maxLines: 1 });
}

export interface LockContent {
  chip: string;
  /** Empty unless the QR backup is switched on. */
  qr: string;
  name: string;
  meta: string;
  alertTitle: string;
  alertBody: string;
  /** Uppercase label above the second block, e.g. "TÜRKÇE". Empty when unused. */
  altLanguage: string;
  alertTitleAlt: string;
  alertBodyAlt: string;
  rows: { label: string; value: string }[];
  note: string;
  contacts: { name: string; relation: string; phone: string }[];
  footer: string;
  /** The date the record was last checked, e.g. "7 Dec 2026". Empty when unset. */
  reviewed: string;
}

export function buildContent(profile: Profile, design: Design): LockContent {
  const rows: { label: string; value: string }[] = [];

  const basal = joinNonEmpty(
    [profile.basalName, joinNonEmpty([profile.basalDose, profile.basalTime ? `at ${profile.basalTime}` : ""], " ")],
    " · ",
  );
  if (basal) rows.push({ label: "BASAL", value: basal });

  const bolus = joinNonEmpty([profile.bolusName, profile.bolusDose, profile.bolusNote]);
  if (bolus) rows.push({ label: "BOLUS", value: bolus });

  if (profile.pump.trim()) rows.push({ label: "PUMP", value: profile.pump.trim() });
  if (profile.cgm.trim()) rows.push({ label: "CGM", value: profile.cgm.trim() });

  const doctor = joinNonEmpty([profile.doctorName, profile.doctorPhone]);
  if (doctor) rows.push({ label: "DOCTOR", value: doctor });

  const note = joinNonEmpty([
    profile.allergies.trim() ? `Allergies: ${profile.allergies.trim()}` : "",
    profile.otherMeds.trim() ? `Other meds: ${profile.otherMeds.trim()}` : "",
    profile.conditions.trim(),
  ]);

  const contacts = profile.contacts
    .filter((c) => c.name.trim() || c.phone.trim())
    .slice(0, 3)
    .map((c) => ({
      name: c.name.trim() || "Emergency contact",
      relation: c.relation.trim(),
      phone: c.phone.trim(),
    }));

  return {
    chip: "TYPE 1 DIABETES",
    qr: design.showQr ? buildQrText(profile) : "",
    name: profile.fullName.trim() || "Your name",
    meta: joinNonEmpty([
      profile.bloodType.trim() ? `Blood ${profile.bloodType.trim()}` : "",
      profile.weight.trim(),
      profile.birthday ? `Born ${formatBirthday(profile.birthday)}` : "",
    ]),
    alertTitle: (profile.alertTitle.trim() || "NO INSULIN IF UNCONSCIOUS").toUpperCase(),
    alertBody: profile.alertBody.trim(),
    altLanguage: profile.altLanguage.trim(),
    alertTitleAlt: profile.alertTitleAlt.trim(),
    alertBodyAlt: profile.alertBodyAlt.trim(),
    rows,
    note,
    contacts,
    footer: design.showFooter
      ? profile.footerNote.trim() || "Emergency lock screen · not a medical device"
      : "",
    reviewed: profile.reviewedAt ? formatReviewDate(profile.reviewedAt) : "",
  };
}

/* ------------------------------------------------------------------ *
 * Scratch canvases
 *
 * Every render blurs a photo and samples a panel; allocating a fresh canvas
 * each time made a slider drag spend most of its frame in the allocator.
 * ------------------------------------------------------------------ */

const scratchPool: HTMLCanvasElement[] = [];

function scratch(index: number, w: number, h: number): HTMLCanvasElement {
  let canvas = scratchPool[index];
  if (!canvas) {
    canvas = document.createElement("canvas");
    scratchPool[index] = canvas;
  }
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  return canvas;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  design: Design,
  overscan = 0,
): void {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const targetW = w + overscan * 2;
  const targetH = h + overscan * 2;
  const zoom = Math.max(1, design.wallpaperZoom);
  const scale = Math.max(targetW / iw, targetH / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const freeX = Math.max(0, dw - targetW);
  const freeY = Math.max(0, dh - targetH);
  const dx = (w - dw) / 2 + (design.wallpaperX * freeX) / 2 - overscan;
  const dy = (h - dh) / 2 + (design.wallpaperY * freeY) / 2 - overscan;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function paintScrim(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  design: Design,
): void {
  const a = Math.min(1, Math.max(0, design.scrim / 100));
  const dark = design.surface === "ink";
  const c = dark ? "8,10,14" : "250,247,241";
  const stops: [number, number][] = dark
    ? [
        [0, 0.1],
        [0.35, 0.3],
        [0.62, 0.62],
        [1, 0.94],
      ]
    : [
        [0, 0.06],
        [0.35, 0.24],
        [0.62, 0.58],
        [1, 0.92],
      ];
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  for (const [stop, value] of stops) {
    gradient.addColorStop(stop, `rgba(${c},${(value * a).toFixed(3)})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  const top = ctx.createLinearGradient(0, 0, 0, h * 0.2);
  top.addColorStop(0, `rgba(${c},${((dark ? 0.3 : 0.24) * a).toFixed(3)})`);
  top.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h * 0.2);
}

function paintBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  unit: number,
  design: Design,
  image: HTMLImageElement | null,
  accent: string,
): void {
  if (!image) {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    if (design.surface === "ink") {
      gradient.addColorStop(0, "#1C232B");
      gradient.addColorStop(0.55, "#12171D");
      gradient.addColorStop(1, "#090C10");
    } else {
      gradient.addColorStop(0, "#FCF8F1");
      gradient.addColorStop(0.5, "#F1EBE1");
      gradient.addColorStop(1, "#E5DCCF");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(
      w * 0.82,
      h * 0.14,
      0,
      w * 0.82,
      h * 0.14,
      Math.max(w, h) * 0.8,
    );
    glow.addColorStop(0, alpha(accent, design.surface === "ink" ? 0.34 : 0.22));
    glow.addColorStop(1, alpha(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  } else if (design.blur > 0.5) {
    const tmp = scratch(0, Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2)));
    const tctx = tmp.getContext("2d");
    if (tctx) {
      drawCover(tctx, image, tmp.width, tmp.height, design, unit * 0.5);
      try {
        ctx.filter = `blur(${design.blur * unit * 0.5}px)`;
        ctx.drawImage(tmp, 0, 0, w, h);
        ctx.filter = "none";
      } catch {
        ctx.drawImage(tmp, 0, 0, w, h);
      }
    }
  } else {
    drawCover(ctx, image, w, h, design, unit * 2);
  }
  paintScrim(ctx, w, h, design);
}

// The glass only changes when the photo or its treatment does, so a template,
// accent or type-scale change can reuse the copy the last render just made. One
// entry is enough: the studio never needs two different backdrops at once.
let lastBackdrop: { key: string; canvas: HTMLCanvasElement } | null = null;
const BACKDROP_MAX_PIXELS = 1_500_000;

function makeBackdrop(
  w: number,
  h: number,
  unit: number,
  design: Design,
  image: HTMLImageElement,
): HTMLCanvasElement | null {
  const key = [
    w,
    h,
    image.src,
    design.wallpaperZoom,
    design.wallpaperX,
    design.wallpaperY,
    design.blur,
    design.scrim,
    design.surface,
  ].join("|");
  if (lastBackdrop?.key === key) return lastBackdrop.canvas;

  const scale = 0.4;
  const bw = Math.max(2, Math.round(w * scale));
  const bh = Math.max(2, Math.round(h * scale));
  const small = scratch(1, bw, bh);
  const sctx = small.getContext("2d");
  if (!sctx) return null;
  drawCover(sctx, image, bw, bh, design, unit * scale * 1.5);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d");
  if (!octx) return null;
  try {
    octx.filter = `blur(${Math.max(10, 20 * unit) * scale}px) saturate(1.18)`;
  } catch {
    /* no filter support: an unblurred tint is still readable */
  }
  octx.drawImage(small, 0, 0, w, h);
  // The glass must carry the same darkening as the wallpaper behind it,
  // otherwise a bright photo turns every panel into grey soup.
  paintScrim(octx, w, h, design);

  // An export-sized backdrop is not worth holding on to.
  if (w * h <= BACKDROP_MAX_PIXELS) lastBackdrop = { key, canvas: out };
  return out;
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | [number, number, number, number],
  pal: Palette,
  backdrop: HTMLCanvasElement | null,
  fullW: number,
  fullH: number,
  unit: number,
  onPaint?: PanelProbe,
): void {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  if (backdrop) ctx.drawImage(backdrop, 0, 0, fullW, fullH);
  ctx.fillStyle = pal.panel;
  ctx.fillRect(x, y, w, h);
  const highlight = ctx.createLinearGradient(0, y, 0, y + h);
  highlight.addColorStop(0, pal.highlight);
  highlight.addColorStop(0.4, "rgba(255,255,255,0)");
  ctx.fillStyle = highlight;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = pal.panelBorder;
  ctx.lineWidth = Math.max(1, unit * 0.7);
  ctx.stroke();
  ctx.restore();

  // Still nothing but glass under the panel: a good moment to read its colour.
  onPaint?.({ x, y, w, h });
}

export interface CardParts {
  chip: boolean;
  nameSize: number;
  meta: boolean;
  alert: boolean;
  alertTitle: boolean;
  rows: boolean;
  note: boolean;
  contacts: boolean;
  qr: boolean;
  footer: boolean;
}

function alertBlock(
  ctx: Ctx,
  c: LockContent,
  pal: Palette,
  unit: number,
  width: number,
  showTitle: boolean,
): Item {
  const padX = 14 * unit;
  const padY = 12 * unit;
  const barW = 3 * unit;
  const innerX = padX + barW + 10 * unit;
  const innerW = width - innerX - padX;
  const parts: Item[] = [];

  if (showTitle && c.alertTitle) {
    parts.push(
      textItem(ctx, c.alertTitle, {
        x: innerX,
        maxWidth: innerW,
        size: 15 * unit,
        weight: 800,
        color: pal.ink,
        tracking: 0.5 * unit,
        lineHeight: 1.18,
        maxLines: 2,
      }),
    );
  }
  if (c.alertBody) {
    if (parts.length) parts.push(gapItem(6 * unit));
    parts.push(
      textItem(ctx, c.alertBody, {
        x: innerX,
        maxWidth: innerW,
        size: 12 * unit,
        weight: 500,
        color: pal.soft,
        lineHeight: 1.36,
        maxLines: 4,
      }),
    );
  }

  // The second language sits inside the same panel, under a small label that names
  // it, so a reader who cannot parse the first block still lands here first.
  if (c.alertTitleAlt || c.alertBodyAlt) {
    if (parts.length) parts.push(gapItem(9 * unit));
    if (c.altLanguage) {
      parts.push(
        textItem(ctx, c.altLanguage, {
          x: innerX,
          maxWidth: innerW,
          size: 8.5 * unit,
          weight: 800,
          color: pal.muted,
          tracking: 1.2 * unit,
          lineHeight: 1.4,
          maxLines: 1,
        }),
        gapItem(3 * unit),
      );
    }
    if (c.alertTitleAlt) {
      parts.push(
        textItem(ctx, c.alertTitleAlt, {
          x: innerX,
          maxWidth: innerW,
          size: 13 * unit,
          weight: 800,
          color: pal.ink,
          tracking: 0.3 * unit,
          lineHeight: 1.2,
          maxLines: 2,
        }),
      );
    }
    if (c.alertBodyAlt) {
      if (c.alertTitleAlt) parts.push(gapItem(4 * unit));
      parts.push(
        textItem(ctx, c.alertBodyAlt, {
          x: innerX,
          maxWidth: innerW,
          size: 11 * unit,
          weight: 500,
          color: pal.soft,
          lineHeight: 1.34,
          maxLines: 3,
        }),
      );
    }
  }

  const body = stack(parts);
  const h = body.h + padY * 2;

  return {
    h,
    draw(y: number) {
      ctx.save();
      roundRectPath(ctx, 0, y, width, h, 12 * unit);
      ctx.fillStyle = alpha(pal.accent, 0.2);
      ctx.fill();
      roundRectPath(ctx, padX, y + padY * 0.6, barW, h - padY * 1.2, barW / 2);
      ctx.fillStyle = pal.accent;
      ctx.fill();
      ctx.restore();
      body.draw(y + padY);
    },
  };
}

function rowItem(
  ctx: Ctx,
  row: { label: string; value: string },
  pal: Palette,
  unit: number,
  width: number,
): Item {
  const label = textItem(ctx, row.label, {
    maxWidth: 56 * unit,
    size: 8.5 * unit,
    weight: 700,
    color: pal.muted,
    tracking: 1.2 * unit,
    lineHeight: 1.5,
    maxLines: 1,
  });
  const value = textItem(ctx, row.value, {
    x: 62 * unit,
    maxWidth: width - 62 * unit,
    size: 13.5 * unit,
    weight: 600,
    color: pal.ink,
    lineHeight: 1.3,
    maxLines: 2,
  });
  const h = Math.max(label.h, value.h);
  return {
    h,
    draw(y: number) {
      label.draw(y + (h - label.h) / 2);
      value.draw(y);
    },
  };
}

function contactsBlock(
  ctx: Ctx,
  contacts: LockContent["contacts"],
  pal: Palette,
  unit: number,
  width: number,
): Item {
  const head = textItem(ctx, "EMERGENCY CONTACTS", {
    maxWidth: width,
    size: 8.5 * unit,
    weight: 700,
    color: pal.muted,
    tracking: 1.3 * unit,
    lineHeight: 1.5,
    maxLines: 1,
  });
  const items: Item[] = [head, gapItem(6 * unit)];
  contacts.forEach((contact, index) => {
    if (index) items.push(gapItem(5 * unit));
    const left = textItem(ctx, joinNonEmpty([contact.name, contact.relation], " · "), {
      maxWidth: width * 0.56,
      size: 12.5 * unit,
      weight: 600,
      color: pal.ink,
      lineHeight: 1.3,
      maxLines: 1,
    });
    const right = textItem(ctx, contact.phone, {
      x: width * 0.58,
      maxWidth: width * 0.42,
      size: 12.5 * unit,
      weight: 600,
      color: pal.accentText,
      lineHeight: 1.3,
      maxLines: 1,
      align: "right",
    });
    const h = Math.max(left.h, right.h);
    items.push({
      h,
      draw(y: number) {
        left.draw(y);
        right.draw(y);
      },
    });
  });
  return stack(items);
}

function qrBlock(ctx: Ctx, c: LockContent, pal: Palette, unit: number, width: number): Item {
  const box = 76 * unit;
  const gap = 12 * unit;
  const captionW = width - box - gap;
  const caption = stack([
    textItem(ctx, "SCAN FOR THE SAME RECORD", {
      x: box + gap,
      maxWidth: captionW,
      size: 8.5 * unit,
      weight: 700,
      color: pal.muted,
      tracking: 1.2 * unit,
      lineHeight: 1.5,
      maxLines: 1,
    }),
    gapItem(3 * unit),
    textItem(ctx, "Any phone camera opens it if a tag is not at hand.", {
      x: box + gap,
      maxWidth: captionW,
      size: 10.5 * unit,
      weight: 500,
      color: pal.soft,
      lineHeight: 1.35,
      maxLines: 2,
    }),
  ]);
  const h = Math.max(box, caption.h);

  return {
    h,
    draw(y: number) {
      const top = y + (h - box) / 2;
      ctx.save();
      roundRectPath(ctx, 0, top, box, box, 7 * unit);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
      const pad = 5 * unit;
      drawQr(ctx, c.qr, pad, top + pad, box - pad * 2, "#11151A", "#FFFFFF");
      caption.draw(y + (h - caption.h) / 2);
    },
  };
}

function footerBlock(
  ctx: Ctx,
  text: string,
  reviewed: string,
  pal: Palette,
  unit: number,
  width: number,
): Item {
  const lineH = Math.max(1, 0.8 * unit);
  const rule: Item = {
    h: lineH,
    draw(y: number) {
      ctx.fillStyle = pal.panelBorder;
      ctx.fillRect(0, y, width, lineH);
    },
  };
  const items: Item[] = [rule, gapItem(8 * unit)];
  if (text) {
    items.push(
      textItem(ctx, text.toUpperCase(), {
        maxWidth: width,
        size: 8.5 * unit,
        weight: 600,
        color: pal.muted,
        tracking: 1.1 * unit,
        lineHeight: 1.5,
        maxLines: 1,
      }),
    );
  }
  // A dose nobody has confirmed in a year is worth a date, not a guess.
  if (reviewed) {
    if (text) items.push(gapItem(3 * unit));
    items.push(
      textItem(ctx, `Reviewed ${reviewed}`, {
        maxWidth: width,
        size: 8 * unit,
        weight: 600,
        color: pal.muted,
        tracking: 1 * unit,
        lineHeight: 1.4,
        maxLines: 1,
      }),
    );
  }
  return stack(items);
}

export function buildCardFlow(
  ctx: Ctx,
  c: LockContent,
  pal: Palette,
  unit: number,
  width: number,
  parts: CardParts,
): Item {
  const items: Item[] = [];
  const block = (item: Item, spaceBefore = 0) => {
    if (item.h <= 0) return;
    if (items.length && spaceBefore) items.push(gapItem(spaceBefore * unit));
    items.push(item);
  };

  if (parts.chip) {
    const label = textItem(ctx, c.chip, {
      x: 10 * unit,
      maxWidth: width - 10 * unit,
      size: 10 * unit,
      weight: 800,
      color: pal.soft,
      tracking: 1.6 * unit,
      lineHeight: 1.1,
      maxLines: 1,
    });
    const h = Math.max(9 * unit, label.h);
    block({
      h,
      draw(y: number) {
        ctx.save();
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(4 * unit, y + h / 2, 3.2 * unit, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        label.draw(y + (h - label.h) / 2);
      },
    });
  }

  block(
    textItem(ctx, c.name, {
      maxWidth: width,
      size: parts.nameSize * unit,
      weight: 700,
      color: pal.ink,
      lineHeight: 1.06,
      maxLines: 2,
    }),
    parts.chip ? 8 : 0,
  );

  if (parts.meta && c.meta) {
    block(
      textItem(ctx, c.meta, {
        maxWidth: width,
        size: 11.5 * unit,
        weight: 500,
        color: pal.muted,
        lineHeight: 1.35,
        maxLines: 2,
      }),
      5,
    );
  }

  if (parts.alert) {
    const alert = alertBlock(ctx, c, pal, unit, width, parts.alertTitle);
    if (alert.h > 0) block(alert, 15);
  }

  if (parts.rows && c.rows.length) {
    const stacked: Item[] = [];
    c.rows.forEach((row, index) => {
      if (index) stacked.push(gapItem(6 * unit));
      stacked.push(rowItem(ctx, row, pal, unit, width));
    });
    block(stack(stacked), 15);
  }

  if (parts.note && c.note) {
    block(
      textItem(ctx, c.note, {
        maxWidth: width,
        size: 11 * unit,
        weight: 500,
        color: pal.soft,
        lineHeight: 1.4,
        maxLines: 3,
      }),
      10,
    );
  }

  if (parts.contacts && c.contacts.length) {
    block(contactsBlock(ctx, c.contacts, pal, unit, width), 14);
  }

  // Last, so it never pushes the instruction or the phone numbers down.
  if (parts.qr && c.qr) {
    block(qrBlock(ctx, c, pal, unit, width), 14);
  }

  if (parts.footer && (c.footer || c.reviewed)) {
    block(footerBlock(ctx, c.footer, c.reviewed, pal, unit, width), 14);
  }

  return stack(items);
}

/* ------------------------------------------------------------------ *
 * Templates
 * ------------------------------------------------------------------ */

function safeTop(design: Design, h: number): number {
  return design.clockSafe ? h * 0.3 : h * 0.055;
}

function safeBottom(h: number, unit: number): number {
  return h - Math.max(h * 0.045, 20 * unit);
}

function fitCard(
  ctx: Ctx,
  c: LockContent,
  pal: Palette,
  unit: number,
  width: number,
  parts: CardParts,
  avail: number,
  startScale: number,
): Item {
  let k = startScale;
  let flow = buildCardFlow(ctx, c, pal, unit * k, width, parts);
  if (flow.h > avail) {
    // Estimate the fit instead of creeping towards it: fourteen blind shrink
    // steps cost a slider drag its whole frame.
    k = Math.max(0.56, Math.min(k, (k * avail) / flow.h));
    flow = buildCardFlow(ctx, c, pal, unit * k, width, parts);
    for (let i = 0; i < 4 && flow.h > avail && k > 0.56; i++) {
      k = Math.max(0.56, k * 0.96);
      flow = buildCardFlow(ctx, c, pal, unit * k, width, parts);
    }
  }
  return flow;
}

function drawSignal(
  ctx: Ctx,
  c: LockContent,
  design: Design,
  pal: Palette,
  w: number,
  h: number,
  unit: number,
  backdrop: HTMLCanvasElement | null,
  probe?: PanelProbe,
): void {
  const margin = 20 * unit;
  const cardW = w - margin * 2;
  const pad = 20 * unit;
  const bottom = safeBottom(h, unit);
  const top = safeTop(design, h);
  const width = cardW - pad * 2;
  const avail = bottom - top - pad * 2;

  const flow = fitCard(
    ctx,
    c,
    pal,
    unit,
    width,
    {
      chip: true,
      nameSize: 30,
      meta: true,
      alert: true,
      alertTitle: true,
      rows: true,
      note: true,
      contacts: true,
      qr: true,
      footer: true,
    },
    avail,
    design.fontScale,
  );

  const cardH = Math.min(flow.h + pad * 2, bottom - top);
  const cardY = bottom - cardH;
  const radius = 26 * unit;

  drawPanel(ctx, margin, cardY, cardW, cardH, radius, pal, backdrop, w, h, unit, probe);

  ctx.save();
  roundRectPath(ctx, margin, cardY, cardW, cardH, radius);
  ctx.clip();
  ctx.translate(margin + pad, cardY + pad);
  flow.draw(0);
  ctx.restore();
}

/**
 * The accent bar's lines: the rule in capitals, then the same rule in the
 * reader's other language when one is filled in. Two lines rather than one
 * long one, so neither headline has to shrink to fit.
 */
export function splitBarLines(c: LockContent): string[] {
  const lines = [[c.chip, c.alertTitle].filter(Boolean).join("  ·  ")];
  if (c.alertTitleAlt) {
    lines.push(c.altLanguage ? `${c.altLanguage} · ${c.alertTitleAlt}` : c.alertTitleAlt);
  }
  return lines;
}

function drawSplit(
  ctx: Ctx,
  c: LockContent,
  design: Design,
  pal: Palette,
  w: number,
  h: number,
  unit: number,
  backdrop: HTMLCanvasElement | null,
  probe?: PanelProbe,
): void {
  const margin = 20 * unit;
  const cardW = w - margin * 2;
  const top = safeTop(design, h);
  const bottom = safeBottom(h, unit);
  const barH = 44 * unit;

  ctx.save();
  roundRectPath(ctx, margin, top, cardW, barH, 13 * unit);
  ctx.fillStyle = pal.accent;
  ctx.fill();
  ctx.restore();

  const barItems: Item[] = [];
  splitBarLines(c).forEach((line, index) => {
    if (index) barItems.push(gapItem(3 * unit));
    barItems.push(
      fittedLine(ctx, line, {
        x: margin + 16 * unit,
        maxWidth: cardW - 32 * unit,
        size: 10.5 * unit,
        weight: 800,
        color: pal.onAccent,
        tracking: 1.1 * unit,
      }),
    );
  });
  const barText = stack(barItems);
  barText.draw(top + (barH - barText.h) / 2);

  const pad = 20 * unit;
  const width = cardW - pad * 2;
  const limitTop = top + barH + 14 * unit;
  const avail = bottom - limitTop - pad * 2;

  const flow = fitCard(
    ctx,
    c,
    pal,
    unit,
    width,
    {
      chip: false,
      nameSize: 28,
      meta: true,
      alert: true,
      alertTitle: false,
      rows: true,
      note: true,
      contacts: true,
      qr: true,
      footer: true,
    },
    avail,
    design.fontScale,
  );

  const cardH = Math.min(flow.h + pad * 2, bottom - limitTop);
  const cardY = bottom - cardH;
  const radius = 24 * unit;

  drawPanel(ctx, margin, cardY, cardW, cardH, radius, pal, backdrop, w, h, unit, probe);

  ctx.save();
  roundRectPath(ctx, margin, cardY, cardW, cardH, radius);
  ctx.clip();
  ctx.translate(margin + pad, cardY + pad);
  flow.draw(0);
  ctx.restore();
}

function drawRail(
  ctx: Ctx,
  c: LockContent,
  design: Design,
  pal: Palette,
  w: number,
  h: number,
  unit: number,
  backdrop: HTMLCanvasElement | null,
  probe?: PanelProbe,
): void {
  const x = 20 * unit;
  const panelW = Math.min(w * 0.86, 336 * unit);
  const top = safeTop(design, h);
  const bottom = safeBottom(h, unit);
  const pad = 24 * unit;
  const width = panelW - pad * 2;
  const footerTop = bottom - 44 * unit;
  const contentTop = top + 24 * unit;
  const contentBottom = footerTop - 8 * unit;

  const build = (k: number) => {
    const u = unit * k;
    const main = buildCardFlow(ctx, c, pal, u, width, {
      chip: true,
      nameSize: 27,
      meta: true,
      alert: true,
      alertTitle: true,
      rows: true,
      note: true,
      contacts: false,
      qr: true,
      footer: false,
    });
    const contacts = c.contacts.length ? contactsBlock(ctx, c.contacts, pal, u, width) : null;
    return { main, contacts, u };
  };

  let k = design.fontScale;
  let built = build(k);
  const total = () => built.main.h + (built.contacts ? 20 * built.u + built.contacts.h : 0);
  const room = contentBottom - contentTop;
  if (total() > room) {
    k = Math.max(0.58, Math.min(k, (k * room) / total()));
    built = build(k);
    for (let i = 0; i < 4 && total() > room && k > 0.58; i++) {
      k = Math.max(0.58, k * 0.96);
      built = build(k);
    }
  }

  const radius = 26 * unit;
  drawPanel(ctx, x, top, panelW, bottom - top, radius, pal, backdrop, w, h, unit, probe);

  ctx.save();
  roundRectPath(ctx, x, top, panelW, bottom - top, radius);
  ctx.clip();

  ctx.translate(x + pad, contentTop);
  built.main.draw(0);
  ctx.restore();

  if (built.contacts) {
    ctx.save();
    roundRectPath(ctx, x, top, panelW, bottom - top, radius);
    ctx.clip();
    ctx.translate(x + pad, contentBottom - built.contacts.h);
    built.contacts.draw(0);
    ctx.restore();
  }

  if (c.footer) {
    ctx.save();
    roundRectPath(ctx, x, top, panelW, bottom - top, radius);
    ctx.clip();
    ctx.fillStyle = pal.panelBorder;
    ctx.fillRect(x + pad, footerTop, width, Math.max(1, 0.8 * unit));
    const foot = textItem(ctx, c.footer.toUpperCase(), {
      x: x + pad,
      maxWidth: width,
      size: 8.5 * unit,
      weight: 600,
      color: pal.muted,
      tracking: 1.1 * unit,
      lineHeight: 1.4,
      maxLines: 1,
    });
    foot.draw(footerTop + 9 * unit);
    ctx.restore();
  }
}

function drawClarity(
  ctx: Ctx,
  c: LockContent,
  design: Design,
  pal: Palette,
  w: number,
  h: number,
  unit: number,
  probe?: PanelProbe,
): void {
  const margin = 30 * unit;
  const barSpace = 15 * unit;
  const width = w - margin * 2 - barSpace;
  const bottom = safeBottom(h, unit);
  const top = safeTop(design, h);
  const avail = bottom - top;

  const flow = fitCard(
    ctx,
    c,
    pal,
    unit,
    width,
    {
      chip: true,
      nameSize: 34,
      meta: true,
      alert: true,
      alertTitle: true,
      rows: true,
      note: true,
      contacts: true,
      qr: true,
      footer: true,
    },
    avail,
    design.fontScale,
  );

  const contentH = Math.min(flow.h, avail);
  const y = bottom - contentH;

  // Without a panel there is nothing between the type and a bright photograph,
  // so Clarity carries its own gradient, anchored to where the text starts.
  const tint = design.surface === "ink" ? "8,10,14" : "250,247,241";
  const strength = 0.55 + (Math.min(100, Math.max(0, design.scrim)) / 100) * 0.45;
  const fade = ctx.createLinearGradient(0, y - 90 * unit, 0, h);
  fade.addColorStop(0, `rgba(${tint},0)`);
  // The type starts a quarter of the way down this gradient; it has to be
  // nearly opaque by then or a bright sky wins.
  fade.addColorStop(0.32, `rgba(${tint},${(0.86 * strength).toFixed(3)})`);
  fade.addColorStop(1, `rgba(${tint},${(0.96 * strength).toFixed(3)})`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, y - 90 * unit, w, h - (y - 90 * unit));

  probe?.({ x: margin, y, w: w - margin, h: bottom - y });

  ctx.save();
  roundRectPath(ctx, margin, y + 6 * unit, 2.6 * unit, Math.max(8 * unit, contentH - 12 * unit), 1.3 * unit);
  ctx.fillStyle = pal.accent;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(margin + barSpace, y);
  flow.draw(0);
  ctx.restore();
}

function drawGuides(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  unit: number,
  design: Design,
  accent: string,
): void {
  ctx.save();
  ctx.strokeStyle = alpha(accent, 0.9);
  ctx.lineWidth = Math.max(1, 0.8 * unit);
  ctx.setLineDash([7 * unit, 6 * unit]);
  if (design.clockSafe) {
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3);
    ctx.lineTo(w, h * 0.3);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, h * 0.955);
  ctx.lineTo(w, h * 0.955);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Legibility
 *
 * Contrast is measured on the pixels the panel actually painted — photo,
 * blur, scrim and tint included — rather than guessed from the settings,
 * because a bright wallpaper is the thing that breaks white text.
 * ------------------------------------------------------------------ */

type PanelProbe = (rect: { x: number; y: number; w: number; h: number }) => void;

export interface ContrastReport {
  /** WCAG ratio for primary text: names, doses, phone numbers. */
  body: number;
  /** WCAG ratio for labels, notes and the footer. */
  muted: number;
  /** The background pixel that fared worst. */
  bg: string;
  panels: number;
}

type RGB = [number, number, number];

function parseRgb(value: string): [number, number, number, number] {
  if (value.startsWith("#")) {
    const clean = value.slice(1);
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
      1,
    ];
  }
  const parts = value.match(/[\d.]+/g)?.map(Number) ?? [];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
}

function luminance([r, g, b]: RGB): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: number, b: number): number {
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

/** Flattens a translucent text colour onto the background it sits on. */
function over(color: string, bg: RGB): RGB {
  const [r, g, b, a] = parseRgb(color);
  return [r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a)];
}

/** WCAG 2.1 contrast between a text colour and the colour behind it. */
export function contrastRatio(foreground: string, background: string): number {
  const bg = parseRgb(background);
  const bgRgb: RGB = [bg[0], bg[1], bg[2]];
  return contrast(luminance(over(foreground, bgRgb)), luminance(bgRgb));
}

function measurePanel(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  pal: Palette,
  dark: boolean,
): Omit<ContrastReport, "panels"> | null {
  const inset = Math.round(Math.min(rect.w, rect.h) * 0.06);
  const x = Math.max(0, Math.round(rect.x) + inset);
  const y = Math.max(0, Math.round(rect.y) + inset);
  const w = Math.min(ctx.canvas.width - x, Math.round(rect.w) - inset * 2);
  const h = Math.min(ctx.canvas.height - y, Math.round(rect.h) - inset * 2);
  if (w < 8 || h < 8) return null;

  // Reading 1.5 M pixels back from the GPU cost ~15 ms a frame. Downscaling the
  // panel into a 160 px sample first is two orders smaller, and it also makes
  // the preview and the export measure the same grid.
  const shrink = Math.min(1, 160 / Math.max(w, h));
  const sw = Math.max(8, Math.round(w * shrink));
  const sh = Math.max(8, Math.round(h * shrink));
  const sampler = scratch(3, sw, sh);
  const sctx = sampler.getContext("2d", { willReadFrequently: true });
  if (!sctx) return null;

  sctx.clearRect(0, 0, sw, sh);
  sctx.drawImage(ctx.canvas, x, y, w, h, 0, 0, sw, sh);

  let data: Uint8ClampedArray;
  try {
    data = sctx.getImageData(0, 0, sw, sh).data;
  } catch {
    return null; // a cross-origin photo would taint the canvas
  }

  const lums: number[] = [];
  const rgbs: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const rgb: RGB = [data[i], data[i + 1], data[i + 2]];
    lums.push(luminance(rgb));
    rgbs.push(rgb);
  }
  if (!lums.length) return null;

  // The worst tenth of the panel, not the single worst pixel: one blown
  // highlight should not condemn a wallpaper that is otherwise fine.
  const order = lums.map((_, index) => index).sort((a, b) => lums[a] - lums[b]);
  const pick = order[Math.min(order.length - 1, Math.floor(order.length * (dark ? 0.88 : 0.12)))];
  const bgLum = lums[pick];
  const bgRgb = rgbs[pick];

  return {
    body: contrast(luminance(over(pal.ink, bgRgb)), bgLum),
    muted: contrast(luminance(over(pal.muted, bgRgb)), bgLum),
    bg: `rgb(${bgRgb.map((c) => Math.round(c)).join(" ")})`,
  };
}

export interface RenderOptions {
  width: number;
  height: number;
  image?: HTMLImageElement | null;
  /** Safety guides: on-screen preview only, never in the export. */
  preview?: boolean;
  /** Reads the painted glass and returns its contrast against the text. */
  collectContrast?: boolean;
}

export function renderLockScreen(
  canvas: HTMLCanvasElement,
  profile: Profile,
  design: Design,
  opts: RenderOptions,
): ContrastReport | null {
  const w = Math.max(32, Math.round(opts.width));
  const h = Math.max(32, Math.round(opts.height));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext("2d") as Ctx | null;
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  const unit = Math.min(w, h) / 390;
  const accent = ACCENTS[design.accent]?.hex ?? ACCENTS.coral.hex;
  const pal: Palette = {
    ...BASE_PALETTES[design.surface],
    accent,
    accentText: design.surface === "ink" ? mix(accent, "#FFFFFF", 0.38) : mix(accent, "#000000", 0.22),
    onAccent: readableOn(accent),
  };

  const image = opts.image ?? null;
  paintBackground(ctx, w, h, unit, design, image, accent);

  const content = buildContent(profile, design);
  const backdrop = image ? makeBackdrop(w, h, unit, design, image) : null;

  const sampled: { report: ContrastReport | null } = { report: null };
  const probe: PanelProbe | undefined = opts.collectContrast
    ? (rect) => {
        const sample = measurePanel(ctx, rect, pal, design.surface === "ink");
        if (!sample) return;
        const panels = (sampled.report?.panels ?? 0) + 1;
        sampled.report =
          !sampled.report || sample.body < sampled.report.body
            ? { ...sample, panels }
            : { ...sampled.report, panels };
      }
    : undefined;

  switch (design.template) {
    case "rail":
      drawRail(ctx, content, design, pal, w, h, unit, backdrop, probe);
      break;
    case "split":
      drawSplit(ctx, content, design, pal, w, h, unit, backdrop, probe);
      break;
    case "clarity":
      drawClarity(ctx, content, design, pal, w, h, unit, probe);
      break;
    default:
      drawSignal(ctx, content, design, pal, w, h, unit, backdrop, probe);
      break;
  }

  if (opts.preview && design.showGuides) {
    drawGuides(ctx, w, h, unit, design, accent);
  }

  return sampled.report;
}

/**
 * The record as sentences, for the screen-reader copy under the canvas and for
 * anyone who copies the text out. A canvas alone says nothing to a reader.
 */
export function recordFacts(c: LockContent): string {
  const lines = [
    c.alertTitle ? `Rule: ${c.alertTitle}.` : "",
    c.alertBody,
    c.alertTitleAlt ? `${c.altLanguage || "Second language"}: ${c.alertTitleAlt}.` : "",
    c.alertBodyAlt,
    ...c.rows.map((row) => `${row.label}: ${row.value}.`),
    c.note,
    ...c.contacts.map((person) =>
      `Contact: ${[person.name, person.relation, person.phone].filter(Boolean).join(", ")}.`,
    ),
    c.reviewed ? `Reviewed ${c.reviewed}.` : "",
    c.footer,
  ];
  return lines.map((line) => line.trim()).filter(Boolean).join(" ");
}
