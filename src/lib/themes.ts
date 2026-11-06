/**
 * App color themes. The real colors live in globals.css under
 * :root[data-theme="..."]; this file names them and holds small preview
 * swatches for the picker. The choice is saved per device.
 */

export type ThemeId = "violet" | "electric" | "orange" | "midnight";

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  description: string;
  /** Matches the page background, for the browser's toolbar color. */
  browserColor: string;
  preview: {
    page: string;
    card: string;
    hero: string;
    pop: string;
    ink: string;
    nav: string;
    navActive: string;
    macros: [string, string, string];
  };
}

export const THEMES: ThemeInfo[] = [
  {
    id: "electric",
    name: "Bright Azure",
    description: "Fresh blue, vibrant accents, clean white navigation",
    browserColor: "#f8fafd",
    preview: {
      page: "#f8fafd",
      card: "#ffffff",
      hero: "#176bc3",
      pop: "#f5c64b",
      ink: "#153350",
      nav: "#ffffff",
      navActive: "#176bc3",
      macros: ["#15b6b0", "#f4b63b", "#ce7ada"],
    },
  },
  {
    id: "violet",
    name: "Rich Amethyst",
    description: "Rich purple, colorful macros, clean white navigation",
    browserColor: "#faf9fc",
    preview: {
      page: "#faf9fc",
      card: "#ffffff",
      hero: "#7047b5",
      pop: "#f9d649",
      ink: "#271b3a",
      nav: "#ffffff",
      navActive: "#7047b5",
      macros: ["#3d9bde", "#f2b43d", "#ed699d"],
    },
  },
  {
    id: "orange",
    name: "Fresh Tangerine",
    description: "Warm orange, cheerful accents, clean white navigation",
    browserColor: "#fffaf7",
    preview: {
      page: "#fffaf7",
      card: "#ffffff",
      hero: "#d95c24",
      pop: "#e5b844",
      ink: "#38251d",
      nav: "#ffffff",
      navActive: "#d95c24",
      macros: ["#199c99", "#e5ac33", "#d65b83"],
    },
  },
  {
    id: "midnight",
    name: "Midnight Glow",
    description: "True dark mode with aqua glow",
    browserColor: "#0d0c1a",
    preview: {
      page: "#0d0c1a",
      card: "#18172c",
      hero: "#1e1c3a",
      pop: "#7cf3ff",
      ink: "#eeecff",
      nav: "#121122",
      navActive: "#7cf3ff",
      macros: ["#6fa8ff", "#ffc24d", "#ff7aa8"],
    },
  },
];

/* Bright Azure is now the default theme */
export const DEFAULT_THEME: ThemeId = "electric";

export const THEME_STORAGE_KEY = "plateful:theme";

export function isThemeId(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v);
}

/** Runs in <head> before first paint so the saved theme never flashes. */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var ok=${JSON.stringify(
  THEMES.map((t) => t.id),
)};if(ok.indexOf(t)>-1){document.documentElement.setAttribute("data-theme",t);var c=${JSON.stringify(
  Object.fromEntries(THEMES.map((t) => [t.id, t.browserColor])),
)}[t];var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",c);}}catch(e){}})()`;

export function currentTheme(): ThemeId {
  if (typeof document === "undefined") return DEFAULT_THEME;
  const t = document.documentElement.getAttribute("data-theme");
  return isThemeId(t) ? t : DEFAULT_THEME;
}

export function applyTheme(id: ThemeId) {
  document.documentElement.setAttribute("data-theme", id);

  const color = THEMES.find((t) => t.id === id)?.browserColor;
  const meta = document.querySelector('meta[name="theme-color"]');

  if (meta && color) meta.setAttribute("content", color);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    /* still applied for this visit */
  }
}
