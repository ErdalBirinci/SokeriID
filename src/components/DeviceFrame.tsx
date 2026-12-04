import type { ReactNode } from "react";

interface DeviceFrameProps {
  children: ReactNode;
  width?: number;
  ratio?: number;
  kind?: "ios" | "android";
  chrome?: boolean;
  className?: string;
}

export function DeviceFrame({
  children,
  width = 300,
  ratio = 1179 / 2556,
  kind = "ios",
  chrome = false,
  className,
}: DeviceFrameProps) {
  const now = new Date();
  const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div
      className={`device device--${kind}${className ? ` ${className}` : ""}`}
      style={{ width, ["--device-w" as string]: `${width}px` }}
    >
      <div className="device__screen" style={{ aspectRatio: `${ratio}` }}>
        {children}
        {chrome ? (
          <div className="device__chrome">
            {kind === "ios" ? (
              <div className="chrome chrome--ios">
                <div className="chrome__date">{date}</div>
                <div className="chrome__time">{time}</div>
              </div>
            ) : (
              <div className="chrome chrome--android">
                <div className="chrome__time">{time}</div>
                <div className="chrome__date">{date}</div>
              </div>
            )}
            <div className="device__swipe">
              <span className="device__bar" />
            </div>
          </div>
        ) : null}
        <span className="device__island" aria-hidden="true" />
      </div>
    </div>
  );
}
