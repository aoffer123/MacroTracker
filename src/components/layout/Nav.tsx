"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Home, Plus, UserRound, UtensilsCrossed } from "lucide-react";
import { todayISO } from "@/lib/date";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { cn } from "@/components/ui/cn";

const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/diary", label: "Diary", icon: BookOpen },
  { href: "/foods", label: "My Foods", icon: UtensilsCrossed },
  { href: "/profile", label: "Profile", icon: UserRound },
] as const;

function useAddAction() {
  const pathname = usePathname();
  const { diaryDate } = useAppData();
  const { openSheet } = useUI();
  return () => openSheet({ kind: "addFood", date: pathname === "/diary" ? diaryDate : todayISO() });
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Phone: bottom tab bar with an emphasized center Add button. */
export function BottomNav() {
  const pathname = usePathname();
  const onAdd = useAddAction();
  const left = TABS.slice(0, 2);
  const right = TABS.slice(2);

  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
        {left.map((t) => (
          <Tab key={t.href} {...t} active={isActive(pathname, t.href)} />
        ))}
        <li className="flex justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add food"
            className="-mt-5 mb-2 flex size-[58px] items-center justify-center rounded-full bg-brand-600 text-white shadow-float ring-4 ring-canvas transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <Plus className="size-7" strokeWidth={2.5} aria-hidden />
          </button>
        </li>
        {right.map((t) => (
          <Tab key={t.href} {...t} active={isActive(pathname, t.href)} />
        ))}
      </ul>
    </nav>
  );
}

function Tab({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-500",
          active ? "text-brand-700" : "text-faint hover:text-muted",
        )}
      >
        <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} aria-hidden />
        {label}
      </Link>
    </li>
  );
}

/** Desktop: left rail with the same destinations. */
export function SideNav() {
  const pathname = usePathname();
  const onAdd = useAddAction();
  const { user } = useAppData();
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <Logo />
      <button
        type="button"
        onClick={onAdd}
        className="mt-8 flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-600 font-semibold text-white shadow-sm hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        <Plus className="size-5" aria-hidden /> Add Food
      </button>
      <nav aria-label="Main" className="mt-6">
        <ul className="grid gap-1">
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium focus-visible:outline-2 focus-visible:outline-brand-500",
                    active ? "bg-brand-50 text-brand-700" : "text-muted hover:bg-canvas hover:text-ink",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {user && (
        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-canvas p-3">
          <Avatar name={user.displayName} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.displayName}</p>
            <p className="text-[12px] text-muted">{user.calorieGoal.toLocaleString()} cal goal</p>
          </div>
        </div>
      )}
    </aside>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 1 8 8h-8z" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="text-[19px] font-bold tracking-tight">Plateful</span>
    </div>
  );
}

const AVATAR_COLORS = ["#16a36a", "#3b82f6", "#e2557a", "#f2a516", "#8b5cf6", "#0ea5a4"];

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const color = AVATAR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}
    >
      {initials || "?"}
    </span>
  );
}
