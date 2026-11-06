"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { applyTheme, currentTheme, DEFAULT_THEME, THEMES, type ThemeId, type ThemeInfo } from "@/lib/themes";
import { Card } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";

/** A tiny phone screen in the theme's own colors. */
function Preview({ t }: { t: ThemeInfo }) {
  const p = t.preview;
  return (
    <div aria-hidden className="flex flex-col gap-1.5 rounded-2xl p-2" style={{ background: p.page }}>
      <div className="flex items-center gap-2 rounded-xl p-2" style={{ background: p.hero }}>
        <svg width="26" height="26" viewBox="0 0 26 26">
          <circle cx="13" cy="13" r="10" fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="4" />
          <circle cx="13" cy="13" r="10" fill="none" stroke={p.pop} strokeWidth="4" strokeLinecap="round" strokeDasharray="63" strokeDashoffset="24" transform="rotate(-90 13 13)" />
        </svg>
        <div className="grid flex-1 gap-1">
          <span className="h-1.5 w-3/4 rounded-full bg-white/90" />
          <span className="h-1.5 w-1/2 rounded-full bg-white/50" />
        </div>
      </div>
      <div className="grid gap-1 rounded-xl p-2" style={{ background: p.card }}>
        {p.macros.map((c, i) => (
          <span key={c} className="h-1.5 rounded-full" style={{ background: c, width: `${[70, 85, 45][i]}%` }} />
        ))}
        <span className="mt-0.5 h-3 w-1/2 rounded-full" style={{ background: p.pop }} />
      </div>
      <div className="flex justify-around rounded-full px-2 py-1.5" style={{ background: p.nav }}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="size-1.5 rounded-full" style={{ background: p.navActive, opacity: i === 0 ? 1 : 0.4 }} />
        ))}
      </div>
    </div>
  );
}

/** Pick one of four color themes. Applies instantly and is remembered on this device. */
export function ThemePicker() {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    // The saved theme is already on <html> (set before paint); mirror it here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(currentTheme());
  }, []);

  const choose = (id: ThemeId) => {
    applyTheme(id);
    setTheme(id);
  };

  return (
    <Card className="p-4">
      <fieldset>
        <legend className="sr-only">App theme</legend>
        <div className="grid grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const selected = t.id === theme;
            return (
              <label
                key={t.id}
                className={cn(
                  "relative flex cursor-pointer flex-col gap-2 rounded-3xl border-2 p-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-500",
                  selected ? "border-brand-500 bg-brand-50" : "border-line hover:bg-canvas",
                )}
              >
                <input type="radio" name="theme" value={t.id} checked={selected} onChange={() => choose(t.id)} className="sr-only" />
                <Preview t={t} />
                <span className="px-1 pb-1">
                  <span className="block text-[14px] font-semibold leading-tight">{t.name}</span>
                  <span className="block text-[12px] leading-snug text-muted">{t.description}</span>
                </span>
                {selected && (
                  <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-brand-600 text-white shadow-card">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-3 text-[12px] text-muted">Your theme is saved on this device.</p>
    </Card>
  );
}
