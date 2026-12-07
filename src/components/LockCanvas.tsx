import { useId, useRef } from "react";
import { useCanvasRenderer, useWallpaper } from "../lib/hooks";
import { buildContent, recordFacts, renderLockScreen } from "../lib/render";
import type { ContrastReport } from "../lib/render";
import type { Design, Profile } from "../types";

interface LockCanvasProps {
  profile: Profile;
  design: Design;
  width: number;
  height: number;
  /** The main preview: safety guides and the contrast sample are on. */
  live?: boolean;
  onContrast?: (report: ContrastReport) => void;
  className?: string;
}

/**
 * A live canvas of the generated lock screen. Rendering happens at the requested
 * resolution, so the same component serves the hero mockup and the export.
 */
export function LockCanvas({
  profile,
  design,
  width,
  height,
  live = false,
  onContrast,
  className,
}: LockCanvasProps) {
  const image = useWallpaper(design.wallpaperSrc);
  // A new callback on every parent render must not trigger a re-render.
  const subscriber = useRef(onContrast);
  subscriber.current = onContrast;
  const factsId = useId();

  // No subscriber, no sampling: a drag drops the callback and saves the readback.
  const measuring = live && Boolean(onContrast);

  const ref = useCanvasRenderer(
    (canvas) => {
      const measured = renderLockScreen(canvas, profile, design, {
        width,
        height,
        image,
        preview: live,
        collectContrast: measuring,
      });
      if (measured) subscriber.current?.(measured);
    },
    [profile, design, image, width, height, live, measuring],
  );

  // The canvas takes pixels; this is the same record as words, for people who
  // never see the pixels.
  const facts = recordFacts(buildContent(profile, design));

  return (
    <>
      <canvas
        ref={ref}
        width={width}
        height={height}
        className={className}
        role="img"
        aria-label={`Emergency lock screen preview: ${profile.fullName || "unnamed"} — ${
          design.template
        } template`}
        aria-describedby={live ? factsId : undefined}
      />
      {live ? (
        <p id={factsId} className="sr-only">
          {facts}
        </p>
      ) : null}
    </>
  );
}
