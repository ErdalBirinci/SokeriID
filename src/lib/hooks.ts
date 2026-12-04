import { useEffect, useRef, useState } from "react";

export async function ensureFonts(): Promise<void> {
  if (!("fonts" in document)) return;
  try {
    await Promise.all([
      document.fonts.load("400 24px Inter"),
      document.fonts.load("500 24px Inter"),
      document.fonts.load("600 24px Inter"),
      document.fonts.load("700 24px Inter"),
      document.fonts.load('400 24px "Instrument Serif"'),
    ]);
    await document.fonts.ready;
  } catch {
    /* system fallbacks are fine */
  }
}

export function useWallpaper(src: string): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!src) {
      setImage(null);
      return;
    }
    let alive = true;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (alive) setImage(img);
    };
    img.onerror = () => {
      if (alive) setImage(null);
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);

  return image;
}

/** Re-renders a canvas whenever the supplied deps change, after fonts are ready. */
export function useCanvasRenderer(
  draw: (canvas: HTMLCanvasElement) => void,
  deps: unknown[],
): React.RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement | null>(null);
  // The callback changes on every render; the deps decide when it actually runs.
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    let alive = true;
    void ensureFonts().then(() => {
      if (alive && ref.current) drawRef.current(ref.current);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}
