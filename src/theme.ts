import { Platform, useColorScheme } from "react-native";
import type { Status } from "./types";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// Palette of the mobile design: deep green-black canvas in dark mode, soft mint in light mode, teal brand.
// Red / amber / green appear only where they carry meaning (status pills, counters).
const light = {
  bg: "#F4FBF8",
  surface: "#FFFFFF", // app header
  card: "#E9EFEC",
  cardAlt: "#E3EAE7", // inputs, tiles, buttons
  border: "#BBCAC5",
  text: "#161D1B",
  muted: "#3C4946",
  outline: "#6C7A76",
  chip: "#E3EAE7",
  brand: "#006B5F",
  brandText: "#006B5F",
  brandSoft: "#B8EADF",
  primaryContainer: "#12B8A5", // filled buttons and the active chip
  onPrimaryContainer: "#00423A",
  availTint: "#CFF3E6",
  onAvailTint: "#0B5E49",
  warnTint: "#FDEBC8",
  onWarnTint: "#7A3F08",
  critTint: "#FFDAD6",
  onCritTint: "#93000A",
  danger: "#BA1A1A",
  dangerSoft: "#FFDAD6",
};

const dark: typeof light = {
  bg: "#0E1513",
  surface: "#161D1B",
  card: "#1A211F",
  cardAlt: "#252B2A",
  border: "#3C4946",
  text: "#DDE4E1",
  muted: "#BBCAC5",
  outline: "#859490",
  chip: "#252B2A",
  brand: "#12B8A5",
  brandText: "#4FDBC7",
  brandSoft: "#12B8A533",
  primaryContainer: "#12B8A5",
  onPrimaryContainer: "#00423A",
  availTint: "#13352C",
  onAvailTint: "#6EE7B7",
  warnTint: "#2E2110",
  onWarnTint: "#FCD34D",
  critTint: "#361618",
  onCritTint: "#FCA5A5",
  danger: "#FFB4AB",
  dangerSoft: "#93000A55",
};

/** Monospace font for numbers and times (phone numbers, "updated ... ago"). */
export const MONO = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, SFMono-Regular, Menlo, monospace" });

export type Theme = typeof light & { isDark: boolean };
export type ThemeMode = "system" | "light" | "dark";

const MODE_KEY = "ll_theme_mode";

interface ThemeCtx {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  isDark: boolean;
}
const Ctx = createContext<ThemeCtx | null>(null);

/** Holds the chosen theme (System / Light / Dark) and remembers it between launches. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme() === "dark";
  const [mode, setModeState] = useState<ThemeMode>("system");

  useEffect(() => {
    AsyncStorage.getItem(MODE_KEY)
      .then((v) => {
        if (v === "light" || v === "dark" || v === "system") setModeState(v);
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_KEY, m).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ mode, setMode, isDark: mode === "system" ? system : mode === "dark" }),
    [mode, setMode, system],
  );
  return createElement(Ctx.Provider, { value }, children);
}

export function useThemeMode(): ThemeCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useThemeMode must be used inside <ThemeProvider>");
  return v;
}

export function useTheme(): Theme {
  const v = useContext(Ctx);
  const system = useColorScheme() === "dark";
  const isDark = v ? v.isDark : system;
  return { ...(isDark ? dark : light), isDark };
}

export const STATUS: Record<Status, { label: string; color: string }> = {
  AVAILABLE: { label: "Available", color: "#10b981" },
  LOW: { label: "Few left", color: "#f59e0b" },
  FULL: { label: "Full", color: "#f43f5e" },
  UNKNOWN: { label: "Not updated", color: "#94a3b8" },
};

const RANK: Record<Status, number> = { AVAILABLE: 0, LOW: 1, FULL: 2, UNKNOWN: 3 };
export const statusRank = (s: Status) => RANK[s];
