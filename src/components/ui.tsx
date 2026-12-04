import type { ReactNode } from "react";

/* ------------------------------------------------------------------ *
 * Form primitives
 * ------------------------------------------------------------------ */

interface FieldProps {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  aside?: ReactNode;
}

export function Field({ label, hint, htmlFor, children, aside }: FieldProps) {
  return (
    <label className="field" htmlFor={htmlFor}>
      <span className="field__label">
        {label}
        {aside ? <span className="field__aside">{aside}</span> : null}
      </span>
      {children}
      {hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  type?: "text" | "date" | "tel";
  inputMode?: "text" | "tel" | "numeric" | "decimal";
  maxLength?: number;
  id?: string;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = "text",
  inputMode,
  maxLength,
  id,
}: TextFieldProps) {
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <input
        id={id}
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

interface TextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  rows?: number;
  maxLength?: number;
}

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  hint,
  rows = 3,
  maxLength,
}: TextAreaProps) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        className="input input--area"
        rows={rows}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
}

export function SelectField({ label, value, onChange, options, hint }: SelectFieldProps) {
  return (
    <Field label={label} hint={hint}>
      <div className="select-wrap">
        <select className="input select" value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="chevron" size={16} />
      </div>
    </Field>
  );
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  hint?: string;
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  hint,
}: SliderRowProps) {
  return (
    <div className="slider">
      <div className="slider__head">
        <span className="slider__label">{label}</span>
        <span className="slider__value">{format ? format(value) : value}</span>
      </div>
      <input
        className="slider__input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {hint ? <span className="field__hint">{hint}</span> : null}
    </div>
  );
}

interface SegmentedProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}

export function Segmented<T extends string>({ options, value, onChange, label }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`segmented__item${option.value === value ? " is-active" : ""}`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, hint, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      className={`toggle${checked ? " is-on" : ""}`}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle__track">
        <span className="toggle__knob" />
      </span>
      <span className="toggle__text">
        <span className="toggle__label">{label}</span>
        {hint ? <span className="toggle__hint">{hint}</span> : null}
      </span>
    </button>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warn" | "ok";
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`notice notice--${tone}`}>
      <Icon name={tone === "ok" ? "check" : tone === "warn" ? "info" : "info"} size={18} />
      <div>
        {title ? <strong>{title}</strong> : null}
        {children ? <div className="notice__body">{children}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Icons
 * ------------------------------------------------------------------ */

export type IconName =
  | "arrow"
  | "check"
  | "download"
  | "nfc"
  | "shield"
  | "image"
  | "sparkle"
  | "layers"
  | "clock"
  | "plus"
  | "trash"
  | "info"
  | "lock"
  | "chevron"
  | "share"
  | "print";

const PATHS: Record<IconName, ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M4.5 12.5l5 5 10-11" />,
  download: <path d="M12 4v11m0 0l4-4m-4 4l-4-4M5 19.5h14" />,
  nfc: <path d="M7.5 8.5a6 6 0 000 7M4.8 5.8a10 10 0 000 12.4M16.5 8.5a6 6 0 010 7M19.2 5.8a10 10 0 010 12.4" />,
  shield: <path d="M12 3l7 2.8v6c0 4.6-3 7.7-7 9.2-4-1.5-7-4.6-7-9.2v-6L12 3z" />,
  image: <path d="M4 5h16v14H4zM4 15.5l5-5 4 4 3-3 4 4M9.5 9.6a.9.9 0 100-.1" />,
  sparkle: <path d="M12 3.5l1.9 5.3 5.1 1.7-5.1 1.8L12 17.5l-1.9-5.2L5 10.5l5.1-1.7L12 3.5z" />,
  layers: <path d="M12 3.5l8.5 4.6-8.5 4.7-8.5-4.7L12 3.5zM4 13l8 4.4 8-4.4" />,
  clock: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5.4l3.4 2" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  trash: <path d="M4.5 7h15M9.5 7V4.8h5V7M6.6 7l.9 12.2h9l.9-12.2" />,
  info: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5.5M12 7.8v.1" />,
  lock: <path d="M6 11h12v9H6zM9 11V8.2a3 3 0 016 0V11" />,
  chevron: <path d="M6 9.5l6 6 6-6" />,
  share: <path d="M12 15V4m0 0L8 8m4-4l4 4M5 13.5V19h14v-5.5" />,
  print: <path d="M7.5 8V3.8h9V8M7.5 19H4.8V9.4h14.4V19h-2.7M7.5 14.4h9v5.4h-9z" />,
};

export function Icon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * Brand
 * ------------------------------------------------------------------ */

export function Logo() {
  return (
    <span className="logo">
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="100%" height="100%" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="currentColor" />
          <path
            d="M16 6.5c3.9 5.2 6.6 8.6 6.6 11.6a6.6 6.6 0 11-13.2 0c0-3 2.7-6.4 6.6-11.6z"
            fill="none"
            stroke="#F8F4EC"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="18.4" r="2.7" fill="#FF5A3C" />
        </svg>
      </span>
      <span className="logo__text">SokeriID</span>
    </span>
  );
}
