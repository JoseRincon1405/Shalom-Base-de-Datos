export const THEMES = ["dark", "light", "contrast"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_OPTIONS: Array<{
  value: Theme;
  label: string;
  description: string;
}> = [
  {
    value: "dark",
    label: "Oscuro",
    description: "El aspecto actual de la aplicación.",
  },
  {
    value: "light",
    label: "Claro",
    description: "Fondo claro y texto oscuro.",
  },
  {
    value: "contrast",
    label: "Alto contraste",
    description: "Blanco y negro con acentos amarillos.",
  },
];

export const FONT_SCALES = [1, 1.125, 1.25, 1.5] as const;
export type FontScale = (typeof FONT_SCALES)[number];

export const FONT_SCALE_OPTIONS: Array<{
  value: FontScale;
  label: string;
  percent: string;
}> = [
  { value: 1, label: "Normal", percent: "100%" },
  { value: 1.125, label: "Grande", percent: "112%" },
  { value: 1.25, label: "Muy grande", percent: "125%" },
  { value: 1.5, label: "Extra grande", percent: "150%" },
];

export const THEME_STORAGE_KEY = "inflow-theme";
export const FONT_SCALE_STORAGE_KEY = "inflow-font-scale";

export const DEFAULT_THEME: Theme = "dark";
export const DEFAULT_FONT_SCALE: FontScale = 1;

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && THEMES.includes(value as Theme);
}

export function isFontScale(value: unknown): value is FontScale {
  return typeof value === "number" && FONT_SCALES.includes(value as FontScale);
}

export const PREFERENCES_SCRIPT = `(function(){try{var r=document.documentElement;var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(${JSON.stringify(THEMES)}.indexOf(t)===-1)t="${DEFAULT_THEME}";r.setAttribute("data-theme",t);var s=Number(localStorage.getItem("${FONT_SCALE_STORAGE_KEY}"));if(${JSON.stringify(FONT_SCALES)}.indexOf(s)===-1)s=${DEFAULT_FONT_SCALE};r.style.setProperty("--font-scale",String(s))}catch(e){}})()`;
