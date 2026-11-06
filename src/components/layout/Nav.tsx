"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HouseIcon,
  BookOpenIcon,
  ForkKnifeIcon,
  UserIcon,
  PlusIcon,
  type Icon,
} from "@phosphor-icons/react";
import { todayISO } from "@/lib/date";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { cn } from "@/components/ui/cn";
import { PlatefulLogo } from "./PlatefulLogo";

const TABS = [
  { href: "/", label: "Home", icon: HouseIcon },
  { href: "/diary", label: "Diary", icon: BookOpenIcon },
  { href: "/foods", label: "My Foods", icon: ForkKnifeIcon },
  { href: "/profile", label: "Profile", icon: UserIcon },
] as const;

function useAddAction() {
  const pathname = usePathname();
  const { diaryDate } = useAppData();
  const { openSheet } = useUI();
  return () =>
    openSheet({
      kind: "addFood",
      date: pathname === "/diary" ? diaryDate : todayISO(),
    });
}

function isActive(pathname: string, href: string) {
  if (href === "/profile" && pathname.startsWith("/learn")) {
    return true;
  }

  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Phone: bottom tab bar plus a floating Add button above it. */

/** Phone: bottom navigation with raised center Add button. */
export function BottomNav() {
  const pathname = usePathname();
  const onAdd = useAddAction();

  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-nav-line backdrop-blur bg-nav lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
        {/* Home and Diary */}
        {TABS.slice(0, 2).map((t) => (
          <Tab key={t.href} {...t} active={isActive(pathname, t.href)} />
        ))}

        {/* Center Add button */}
        <li className="flex justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Log food"
            className="-mt-5 mb-2 flex size-[59px] cursor-pointer items-center justify-center rounded-full l bg-fab text-fab-ink shadow-float ring-4 ring-canvas transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <PlusIcon size={28} weight="bold" aria-hidden="true" />
          </button>
        </li>

        {/* My Foods and Profile */}
        {TABS.slice(2).map((t) => (
          <Tab key={t.href} {...t} active={isActive(pathname, t.href)} />
        ))}
      </ul>
    </nav>
  );
}

function Tab({
  href,
  label,
  icon: IconComponent,
  active,
}: {
  href: string;
  label: string;
  icon: Icon;
  active: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-500",
          active
            ? "font-semibold text-nav-active"
            : "text-nav-ink hover:text-nav-active",
        )}
      >
        <IconComponent
          size={23}
          weight={active ? "bold" : "regular"}
          aria-hidden="true"
        />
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
        className="mt-8 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-600 font-semibold text-white shadow-sm hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        <PlusIcon className="size-5" aria-hidden /> Add Food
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
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-muted hover:bg-canvas hover:text-ink",
                  )}
                >
                  <Icon
                    size={20}
                    weight={active ? "fill" : "regular"}
                    aria-hidden="true"
                  />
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
            <p className="text-[12px] text-muted">
              {user.calorieGoal.toLocaleString()} cal goal
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return <PlatefulLogo className={className} size="sm" />;
}

const AVATAR_COLORS = [
  "#16a36a",
  "#3b82f6",
  "#e2557a",
  "#f2a516",
  "#8b5cf6",
  "#0ea5a4",
];

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const color =
    AVATAR_COLORS[
      [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length
    ];
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: color,
        fontSize: size * 0.38,
      }}
    >
      {initials || "?"}
    </span>
  );
}
