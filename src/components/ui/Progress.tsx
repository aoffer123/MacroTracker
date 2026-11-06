import { cn } from "./cn";

interface RingProps {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  tone?: "brand" | "warn";
  /** Override colors, for rings drawn on a colored background. */
  trackColor?: string;
  fillColor?: string;
  children?: React.ReactNode;
  label: string;
}

export function ProgressRing({ value, size = 168, stroke = 14, tone = "brand", trackColor, fillColor, children, label }: RingProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(1, Math.max(0, value)));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor ?? "var(--color-brand-50)"} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={fillColor ?? (tone === "warn" ? "var(--color-warn)" : "var(--color-brand-500)")}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

interface BarProps {
  value: number; // 0..1
  color: string; // css color
  track: string;
  className?: string;
  label: string;
}

export function ProgressBar({ value, color, track, className, label }: BarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn("h-2.5 w-full overflow-hidden rounded-full", className)}
      style={{ background: track }}
    >
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, transition: "width 600ms cubic-bezier(0.22,1,0.36,1)" }} />
    </div>
  );
}
