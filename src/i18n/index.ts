import type { Messages } from "./en";
import asm from "./as";
import bho from "./bho";
import bn from "./bn";
import doi from "./doi";
import en from "./en";
import gu from "./gu";
import hi from "./hi";
import kn from "./kn";
import kok from "./kok";
import ks from "./ks";
import mai from "./mai";
import ml from "./ml";
import mr from "./mr";
import ne from "./ne";
import or from "./or";
import pa from "./pa";
import sd from "./sd";
import ta from "./ta";
import te from "./te";
import ur from "./ur";

export type { Messages };
export type MessageKey = keyof Messages;

/** Top 20 languages for India. `name` is shown in its own script in the selector. */
export const LANGUAGES = [
  { code: "en", name: "English", rtl: false },
  { code: "hi", name: "हिन्दी", rtl: false },
  { code: "bn", name: "বাংলা", rtl: false },
  { code: "mr", name: "मराठी", rtl: false },
  { code: "te", name: "తెలుగు", rtl: false },
  { code: "ta", name: "தமிழ்", rtl: false },
  { code: "gu", name: "ગુજરાતી", rtl: false },
  { code: "ur", name: "اردو", rtl: true },
  { code: "kn", name: "ಕನ್ನಡ", rtl: false },
  { code: "or", name: "ଓଡ଼ିଆ", rtl: false },
  { code: "ml", name: "മലയാളം", rtl: false },
  { code: "pa", name: "ਪੰਜਾਬੀ", rtl: false },
  { code: "as", name: "অসমীয়া", rtl: false },
  { code: "mai", name: "मैथिली", rtl: false },
  { code: "bho", name: "भोजपुरी", rtl: false },
  { code: "ne", name: "नेपाली", rtl: false },
  { code: "kok", name: "कोंकणी", rtl: false },
  { code: "sd", name: "سنڌي", rtl: true },
  { code: "doi", name: "डोगरी", rtl: false },
  { code: "ks", name: "کٲشُر", rtl: true },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANG: Lang = "en";
export const LANG_COOKIE = "ll_lang";

export const isLang = (v: unknown): v is Lang => LANGUAGES.some((l) => l.code === v);

export const isRtl = (lang: Lang) => LANGUAGES.find((l) => l.code === lang)?.rtl ?? false;

/**
 * All languages are bundled with the app. (The website loads each one on demand, but React Native's
 * development server cannot serve on-demand modules reliably, which caused "unknown module" crashes.)
 */
const messages: Record<Lang, Messages> = {
  en,
  hi,
  bn,
  mr,
  te,
  ta,
  gu,
  ur,
  kn,
  or,
  ml,
  pa,
  as: asm,
  mai,
  bho,
  ne,
  kok,
  sd,
  doi,
  ks,
};

export async function loadMessages(lang: Lang): Promise<Messages> {
  return messages[lang];
}

export function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}
