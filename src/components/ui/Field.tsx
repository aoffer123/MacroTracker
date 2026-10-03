"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "./cn";

interface FieldShellProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  id: string;
  children: ReactNode;
  className?: string;
  hideLabel?: boolean;
}

function FieldShell({ label, error, hint, id, children, className, hideLabel }: FieldShellProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={cn("text-sm font-medium text-ink", hideLabel && "sr-only")}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const inputClass = (error?: string) =>
  cn(
    "h-12 w-full rounded-2xl border bg-surface px-4 text-base text-ink placeholder:text-faint transition-colors",
    "focus:outline-none focus:ring-4",
    error ? "border-danger focus:ring-danger/15" : "border-line focus:border-brand-500 focus:ring-brand-500/15",
  );

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  onValueChange: (value: string) => void;
  suffix?: string;
  hideLabel?: boolean;
  fieldClassName?: string;
};

export function TextField({ label, error, hint, onValueChange, suffix, hideLabel, fieldClassName, className, ...rest }: TextFieldProps) {
  const id = useId();
  return (
    <FieldShell label={label} error={error} hint={hint} id={id} hideLabel={hideLabel} className={fieldClassName}>
      <div className="relative">
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(inputClass(error), suffix && "pr-12", className)}
          onChange={(e) => onValueChange(e.target.value)}
          {...rest}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted">{suffix}</span>}
      </div>
    </FieldShell>
  );
}

/** Text input tuned for decimals: numeric keyboard on phones, accepts "3.6". */
export function NumberField(props: TextFieldProps & { integer?: boolean }) {
  const { integer, ...rest } = props;
  return (
    <TextField
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      pattern={integer ? "[0-9]*" : "[0-9]*[.,]?[0-9]*"}
      autoComplete="off"
      enterKeyHint="next"
      {...rest}
      className={cn("tabular", rest.className)}
    />
  );
}

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange"> & {
  label: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
  onValueChange: (value: string) => void;
  hideLabel?: boolean;
  fieldClassName?: string;
};

export function SelectField({ label, error, options, onValueChange, hideLabel, fieldClassName, className, ...rest }: SelectFieldProps) {
  const id = useId();
  return (
    <FieldShell label={label} error={error} id={id} hideLabel={hideLabel} className={fieldClassName}>
      <div className="relative">
        <select
          id={id}
          className={cn(inputClass(error), "appearance-none pr-10", className)}
          onChange={(e) => onValueChange(e.target.value)}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 20 20" fill="currentColor">
          <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </FieldShell>
  );
}
