import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: ReactNode;
  title: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[13px] font-medium text-muted">{eyebrow}</p>
        )}
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
          {title}
        </h1>
      </div>
      {action}
    </header>
  );
}
