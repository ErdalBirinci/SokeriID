import { ACCENTS } from "../data/presets";
import type { Design, Profile } from "../types";
import { joinNonEmpty } from "./format";
import {
  FONT_STACK,
  alpha,
  applyFont,
  buildContent,
  mix,
  roundRectPath,
  stack,
  textItem,
  type Item,
} from "./render";

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

export const CARD_W = 1012;
export const CARD_H = 638;

/** The facts a wallet card has room for, in the order they are read. */
export const DECISION_LABELS: readonly string[] = ["BASAL", "BOLUS", "DOCTOR"];

const ALERT_TOP = 244;
const HEADING_GAP = 28;
const ROWS_TOP = 16;
const ROW_GAP = 8;
/** The footer rule sits at 594: a row that crosses 589 is not drawn. */
const ROW_FLOOR = 589;

/** Where the row stack starts, given the height of the instruction panel. */
export function rowHeadingY(alertH: number): number {
  return ALERT_TOP + alertH + HEADING_GAP;
}

/**
 * Stacks rows under the heading and stops at the footer rule. The card is a
 * fixed 638 px tall, so a row that no longer fits is left off and handed back
 * to the caller instead of disappearing without a trace.
 */
export function placeRows<T extends { h: number }>(
  rows: T[],
  headingY: number,
): { placed: (T & { y: number })[]; dropped: T[] } {
  const placed: (T & { y: number })[] = [];
  let y = headingY + ROWS_TOP;
  for (const row of rows) {
    if (y + row.h > ROW_FLOOR) break;
    placed.push({ ...row, y } as T & { y: number });
    y += row.h + ROW_GAP;
  }
  return { placed, dropped: rows.slice(placed.length) };
}

/**
 * The wallet card: credit-card proportions at 300 dpi, so type sizes are roughly
 * four times their point size. This is the fallback for phones that cannot read a tag.
 */
export function renderMedicalCard(
  canvas: HTMLCanvasElement,
  profile: Profile,
  design: Design,
): void {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d") as Ctx | null;
  if (!ctx) return;

  const accent = ACCENTS[design.accent]?.hex ?? ACCENTS.coral.hex;
  const accentText = mix(accent, "#000000", 0.32);
  const ink = "#12161B";
  const soft = "#3D454F";
  const muted = "#7B7469";
  const hairline = "rgba(18,22,27,0.14)";

  const content = buildContent(profile, { ...design, showFooter: false });

  ctx.clearRect(0, 0, CARD_W, CARD_H);

  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, "#FFFDF8");
  bg.addColorStop(0.55, "#FBF7EF");
  bg.addColorStop(1, "#F3ECE0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const glow = ctx.createRadialGradient(CARD_W * 0.92, -60, 0, CARD_W * 0.92, -60, 560);
  glow.addColorStop(0, alpha(accent, 0.16));
  glow.addColorStop(1, alpha(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.save();
  roundRectPath(ctx, 1, 1, CARD_W - 2, CARD_H - 2, 32);
  ctx.strokeStyle = "rgba(18,22,27,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, 0, 0, CARD_W, CARD_H, 32);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, CARD_W, 9);
  ctx.restore();

  /* Header ---------------------------------------------------------- */

  ctx.textAlign = "left";
  applyFont(ctx, 25, 800, FONT_STACK, false, 3.4);
  ctx.fillStyle = ink;
  ctx.fillText("SOKERIID", 48, 74);
  const wordmarkWidth = ctx.measureText("SOKERIID").width;

  applyFont(ctx, 25, 500, FONT_STACK, false, 3.4);
  ctx.fillStyle = muted;
  ctx.fillText("MEDICAL ID", 48 + wordmarkWidth + 14, 74);

  const pillLabel = "TYPE 1 DIABETES";
  applyFont(ctx, 18, 800, FONT_STACK, false, 2);
  const pillW = ctx.measureText(pillLabel).width + 40;
  const pillH = 42;
  const pillX = CARD_W - 48 - pillW;
  ctx.save();
  roundRectPath(ctx, pillX, 44, pillW, pillH, pillH / 2);
  ctx.fillStyle = alpha(accent, 0.16);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.fillText(pillLabel, pillX + 20, 72);

  /* Identity -------------------------------------------------------- */

  const name = textItem(ctx, content.name, {
    x: 48,
    maxWidth: 620,
    size: 68,
    weight: 700,
    color: ink,
    lineHeight: 1.04,
    maxLines: 1,
  });
  name.draw(96);

  const meta = content.meta
    ? textItem(ctx, content.meta, {
        x: 48,
        maxWidth: 620,
        size: 24,
        weight: 500,
        color: muted,
        lineHeight: 1.3,
        maxLines: 1,
      })
    : null;
  if (meta) meta.draw(100 + name.h);

  ctx.fillStyle = hairline;
  ctx.fillRect(48, 222, CARD_W - 96, 1.5);

  /* Left column: instruction, then the insulin ----------------------- */

  const leftX = 48;
  const leftW = 500;
  const alertY = ALERT_TOP;
  const alertTitle = textItem(ctx, content.alertTitle, {
    x: 38,
    maxWidth: leftW - 58,
    size: 24,
    weight: 800,
    color: ink,
    tracking: 0.7,
    lineHeight: 1.16,
    maxLines: 2,
  });
  const alertBody = content.alertBody
    ? textItem(ctx, content.alertBody, {
        x: 38,
        maxWidth: leftW - 58,
        size: 18,
        weight: 500,
        color: soft,
        lineHeight: 1.3,
        maxLines: 3,
      })
    : null;
  const alertItems: Item[] = [alertTitle];
  if (alertBody) alertItems.push({ h: 6, draw: () => {} } as Item, alertBody);

  // A second language only earns its space when a stranger might not read the
  // first one; the label says which language follows.
  // A wallet card is 638 px tall and has room for three facts, so the second
  // language gets one line here: the label and the headline together. The body
  // lives on the lock screen and the tag, where there is space for it.
  if (content.alertTitleAlt) {
    alertItems.push({ h: 8, draw: () => {} } as Item);
    alertItems.push(
      textItem(
        ctx,
        content.altLanguage
          ? `${content.altLanguage} · ${content.alertTitleAlt}`
          : content.alertTitleAlt,
        {
          x: 38,
          maxWidth: leftW - 58,
          size: 13,
          weight: 800,
          color: ink,
          tracking: 0.3,
          lineHeight: 1.2,
          maxLines: 1,
        },
      ),
    );
  }

  const alertInner = stack(alertItems);
  const alertH = alertInner.h + 32;

  ctx.save();
  roundRectPath(ctx, leftX, alertY, leftW, alertH, 16);
  ctx.fillStyle = alpha(accent, 0.14);
  ctx.fill();
  roundRectPath(ctx, leftX + 16, alertY + 16, 4.5, alertH - 32, 2.5);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(leftX, alertY + 16);
  alertInner.draw(0);
  ctx.restore();

  const leftHeadingY = rowHeadingY(alertH);
  applyFont(ctx, 15, 800, FONT_STACK, false, 1.9);
  ctx.fillStyle = muted;
  ctx.fillText("INSULIN & DEVICES", leftX, leftHeadingY);

  // A wallet card only has room for the three facts that change a decision:
  // the long-acting dose, the mealtime dose, and the clinician.
  const cardRows = content.rows
    .filter((row) => DECISION_LABELS.includes(row.label))
    .map((row) => {
      const value = textItem(ctx, row.value, {
        x: 108,
        maxWidth: leftW - 108,
        size: 22,
        weight: 600,
        color: ink,
        lineHeight: 1.25,
        maxLines: 2,
      });
      const label = textItem(ctx, row.label, {
        maxWidth: 100,
        size: 15,
        weight: 800,
        color: muted,
        tracking: 1.5,
        lineHeight: 1.6,
        maxLines: 1,
      });
      return {
        label: row.label,
        value,
        labelItem: label,
        h: Math.max(label.h, value.h),
      };
    });

  for (const row of placeRows(cardRows, leftHeadingY).placed) {
    ctx.save();
    ctx.translate(leftX, 0);
    row.labelItem.draw(row.y + (row.h - row.labelItem.h) / 2);
    row.value.draw(row.y);
    ctx.restore();
  }

  /* Right column: who to call ---------------------------------------- */

  const rightX = 588;
  const rightW = CARD_W - 48 - rightX;

  applyFont(ctx, 15, 800, FONT_STACK, false, 1.9);
  ctx.fillStyle = muted;
  ctx.fillText("EMERGENCY CONTACTS", rightX, 244);

  let contactY = 266;
  content.contacts.slice(0, 3).forEach((contact) => {
    const title = textItem(ctx, joinNonEmpty([contact.name, contact.relation], " · "), {
      x: rightX,
      maxWidth: rightW,
      size: 22,
      weight: 600,
      color: ink,
      lineHeight: 1.25,
      maxLines: 1,
    });
    if (contactY + title.h > 505) return;
    title.draw(contactY);
    contactY += title.h + 2;
    if (contact.phone) {
      const phone = textItem(ctx, contact.phone, {
        x: rightX,
        maxWidth: rightW,
        size: 20,
        weight: 600,
        color: accentText,
        lineHeight: 1.25,
        maxLines: 1,
      });
      phone.draw(contactY);
      contactY += phone.h;
    }
    contactY += 8;
  });

  if (content.note) {
    ctx.fillStyle = hairline;
    ctx.fillRect(rightX, contactY + 6, rightW, 1);
    const note = textItem(ctx, content.note, {
      x: rightX,
      maxWidth: rightW,
      size: 16,
      weight: 500,
      color: soft,
      lineHeight: 1.4,
      maxLines: 3,
    });
    note.draw(contactY + 18);
  }

  /* Footer ----------------------------------------------------------- */

  ctx.fillStyle = hairline;
  ctx.fillRect(48, 594, CARD_W - 96, 1.5);

  const footer = textItem(
    ctx,
    "OFFLINE MEDICAL ID · NOT A MEDICAL DEVICE · CALL YOUR LOCAL EMERGENCY NUMBER",
    {
      x: 48,
      maxWidth: CARD_W - 96,
      size: 13,
      weight: 700,
      color: muted,
      tracking: 1.7,
      maxLines: 1,
    },
  );
  footer.draw(604);

  // The card is the copy that lives in a wallet for years; it has to say when
  // the doses on it were last confirmed.
  if (content.reviewed) {
    const reviewed = textItem(ctx, `REVIEWED ${content.reviewed.toUpperCase()}`, {
      x: 48,
      maxWidth: CARD_W - 96,
      size: 11,
      weight: 700,
      color: muted,
      tracking: 1.2,
      maxLines: 1,
    });
    reviewed.draw(620);
  }
}
