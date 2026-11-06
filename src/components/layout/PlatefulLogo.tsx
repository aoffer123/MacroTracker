import type { SVGProps } from "react";
import { cn } from "@/components/ui/cn";

type PlatefulLogoProps = {
  className?: string;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg";
};

const SIZES = {
  sm: { icon: "size-9", text: "text-[19px]", gap: "gap-2" },
  md: { icon: "size-11", text: "text-[22px]", gap: "gap-2.5" },
  lg: { icon: "size-16", text: "text-[30px]", gap: "gap-3" },
};

/**
 * A plate with a fork and knife and a little leaf, where the food is split into the three
 * macros (protein, carbs, fat) like a pie chart. Every color is a theme
 * token, so the logo changes with the theme.
 */
export function PlatefulMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect width="48" height="48" rx="14" fill="var(--color-hero)" />
      <circle cx="24" cy="24" r="13" fill="#fff" />
      <circle
        cx="24"
        cy="24"
        r="11.3"
        fill="none"
        stroke="var(--color-hero)"
        strokeOpacity="0.18"
        strokeWidth="1"
      />
      <g stroke="#fff" strokeWidth="1.6" strokeLinejoin="round">
        <path
          d="M24 24L24.00 14.50A9.5 9.5 0 0 1 32.23 28.75Z"
          fill="var(--color-protein)"
        />
        <path
          d="M24 24L32.23 28.75A9.5 9.5 0 0 1 15.77 28.75Z"
          fill="var(--color-carbs)"
        />
        <path
          d="M24 24L15.77 28.75A9.5 9.5 0 0 1 24.00 14.50Z"
          fill="var(--color-fat)"
        />
      </g>
      <g
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M5.5 13v5.5a2 2 0 0 0 4 0V13M7.5 13v22" />
        <path d="M42.5 35V13c-2.6 1.6-3.2 5-3.2 9.5h3.2" />
      </g>
      {/* Leaf sprouting from the top of the plate, in the theme's pop color */}
      <g fill="var(--color-pop)" stroke="var(--color-hero)" strokeWidth="1">
        <path d="M24 10.6c.4-3.6 3.4-6.3 7.6-6.1-.5 3.8-3.8 6.3-7.6 6.1z" />
        <path
          d="M24 10.6c-.2-2.6-2.2-4.6-5-4.6.2 2.8 2.3 4.6 5 4.6z"
          opacity="0.75"
        />
      </g>
    </svg>
  );
}

export function PlatefulLogo({
  className,
  iconOnly = false,
  size = "md",
}: PlatefulLogoProps) {
  const s = SIZES[size];
  return (
    <span className={cn("inline-flex items-center", s.gap, className)}>
      <PlatefulMark className={cn("shrink-0", s.icon)} />
      {iconOnly ? (
        <span className="sr-only">Plateful</span>
      ) : (
        <span
          className={cn(
            "whitespace-nowrap font-extrabold leading-none tracking-[-0.03em] text-ink",
            s.text,
          )}
        >
          Plate<span className="text-brand-700">ful</span>
        </span>
      )}
    </span>
  );
}
