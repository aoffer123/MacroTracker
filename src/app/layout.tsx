import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { DEFAULT_THEME, THEME_BOOT_SCRIPT, THEMES } from "@/lib/themes";
import "./globals.css";

export const metadata: Metadata = {
  title: "Plateful · Calorie & Macro Tracker",
  description:
    "Track calories, protein, carbs and fat with a fast, phone-first food diary.",
  appleWebApp: { capable: true, title: "Plateful", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor:
    THEMES.find((theme) => theme.id === DEFAULT_THEME)?.browserColor ??
    "#f8fafd",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The inline script swaps data-theme before paint, so React should accept the DOM's value.
    <html lang="en" data-theme={DEFAULT_THEME} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
