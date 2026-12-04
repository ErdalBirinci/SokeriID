import { ACCENTS } from "../data/presets";
import type { Design, Profile } from "../types";
import { renderMedicalCard } from "./card";
import { FONT_STACK, applyFont } from "./render";

/** A4 at 300 dpi. Eight wallet cards, cut marks, nothing to scale by hand. */
export const SHEET_W = 2480;
export const SHEET_H = 3508;

const CARD_W = 1012; // 85.6 mm at 300 dpi
const CARD_H = 638; // 54 mm at 300 dpi
const MARGIN = 112;
const GAP_X = 120;
const GAP_Y = 88;
const TOP = 318;

function cropMarks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const arm = 46;
  const gap = 14;
  ctx.save();
  ctx.strokeStyle = "rgba(18,22,27,0.34)";
  ctx.lineWidth = 2;
  const corners: [number, number, number, number][] = [
    [x, y, -1, -1],
    [x + w, y, 1, -1],
    [x, y + h, -1, 1],
    [x + w, y + h, 1, 1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * gap, cy);
    ctx.lineTo(cx + dx * (gap + arm), cy);
    ctx.moveTo(cx, cy + dy * gap);
    ctx.lineTo(cx, cy + dy * (gap + arm));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A print sheet for people who will never write a tag: the card goes in a wallet,
 * on a fridge, or behind a phone case.
 */
export function renderPrintSheet(
  canvas: HTMLCanvasElement,
  profile: Profile,
  design: Design,
): void {
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const accent = ACCENTS[design.accent]?.hex ?? ACCENTS.coral.hex;
  const name = profile.fullName.trim() || "Your name";

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);

  ctx.textAlign = "left";
  applyFont(ctx, 52, 700, FONT_STACK, false, -0.5);
  ctx.fillStyle = "#12161B";
  ctx.fillText(`${name} · emergency medical ID`, MARGIN, 148);

  applyFont(ctx, 26, 500, FONT_STACK);
  ctx.fillStyle = "#635E56";
  ctx.fillText(
    "Cut along the marks. Each card is 85.6 × 54 mm, the size of a credit card.",
    MARGIN,
    200,
  );

  ctx.fillStyle = accent;
  ctx.fillRect(MARGIN, 236, 132, 9);

  // One render, eight copies: the cards are identical by definition.
  const card = document.createElement("canvas");
  renderMedicalCard(card, profile, design);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const x = MARGIN + col * (CARD_W + GAP_X);
      const y = TOP + row * (CARD_H + GAP_Y);
      cropMarks(ctx, x, y, CARD_W, CARD_H);
      ctx.drawImage(card, x, y, CARD_W, CARD_H);
    }
  }

  const footerY = TOP + 4 * CARD_H + 3 * GAP_Y + 74;
  ctx.fillStyle = "rgba(18,22,27,0.14)";
  ctx.fillRect(MARGIN, footerY - 34, SHEET_W - MARGIN * 2, 2);

  applyFont(ctx, 21, 700, FONT_STACK, false, 1.6);
  ctx.fillStyle = "#6F6A62";
  ctx.fillText("SOKERIID · OFFLINE MEDICAL ID · NOT A MEDICAL DEVICE", MARGIN, footerY + 8);
  ctx.textAlign = "right";
  ctx.fillText("CALL YOUR LOCAL EMERGENCY NUMBER", SHEET_W - MARGIN, footerY + 8);
  ctx.textAlign = "left";
}
