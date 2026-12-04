import qrcode from "qrcode-generator";

export interface QrMatrix {
  size: number;
  isDark(row: number, col: number): boolean;
}

/**
 * The same record, as a QR code. Level M survives a scuffed print and still
 * holds the whole payload comfortably.
 */
export function buildQr(text: string, level: "L" | "M" | "Q" | "H" = "M"): QrMatrix | null {
  if (!text.trim()) return null;
  try {
    const qr = qrcode(0, level);
    qr.addData(text, "Byte");
    qr.make();
    return {
      size: qr.getModuleCount(),
      isDark: (row, col) => qr.isDark(row, col),
    };
  } catch {
    // Too much text for any QR version: the card simply goes without one.
    return null;
  }
}

/**
 * Draws a QR at an exact pixel box. Module edges are snapped to whole pixels so
 * the code stays crisp at print resolution.
 */
export function drawQr(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  dark: string,
  light: string,
  quiet = 2,
): boolean {
  const matrix = buildQr(text);
  if (!matrix) return false;

  const span = matrix.size + quiet * 2;
  const cell = size / span;
  const atX = (index: number) => Math.round(x + index * cell);
  const atY = (index: number) => Math.round(y + index * cell);

  ctx.save();
  ctx.fillStyle = light;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = dark;
  for (let row = 0; row < matrix.size; row++) {
    for (let col = 0; col < matrix.size; col++) {
      if (!matrix.isDark(row, col)) continue;
      const left = atX(col + quiet);
      const top = atY(row + quiet);
      ctx.fillRect(left, top, atX(col + quiet + 1) - left, atY(row + quiet + 1) - top);
    }
  }
  ctx.restore();
  return true;
}
