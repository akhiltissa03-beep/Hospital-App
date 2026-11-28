import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Where the LifeLine backend is. The first one that exists wins:
 *
 * 1. The address typed in the app: Settings > Server address (saved on the phone, no rebuild needed).
 * 2. EXPO_PUBLIC_API_URL, written into the app when it is built (.env in development, EAS environment variables for a store build).
 * 3. While developing with Expo, only when EXPO_PUBLIC_API_PORT is set: the computer that serves the app, on that port.
 *
 * No address, host or port is written in the code. See .env.example.
 */
const STORAGE_KEY = "ll_api_url";

/** Backend port on a development computer (EXPO_PUBLIC_API_PORT). Empty = no development guesses. */
const DEV_PORT = (process.env.EXPO_PUBLIC_API_PORT ?? "").replace(/\D/g, "");
/** Extra development host to try, for example when the phone is connected by USB (EXPO_PUBLIC_API_HOST). */
const DEV_HOST = (process.env.EXPO_PUBLIC_API_HOST ?? "").trim();

/** Address of the maps service used for directions (EXPO_PUBLIC_MAPS_URL). Empty = the Navigate button does nothing. */
export const MAPS_URL = (process.env.EXPO_PUBLIC_MAPS_URL ?? "").trim().replace(/\/+$/, "");

/** "192.168.1.4:4000" or "http://192.168.1.4:4000/" become "http://192.168.1.4:4000". Returns null if it is not an address. */
export function normalizeApiUrl(input: string): string | null {
  let v = input.trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = "http://" + v;
  v = v.replace(/\/+$/, "");
  if (!/^https?:\/\/[^\s/:?#]+(:\d{1,5})?(\/[^\s?#]*)?$/i.test(v)) return null;
  // "192.168.1.4.4000" (a dot instead of the colon before the port) is not an address
  const host = v.replace(/^https?:\/\//i, "").split(/[/:]/)[0] ?? "";
  if (/^(\d{1,3}\.){4}\d+$/.test(host)) return null;
  return v;
}

/** The address that comes with the app (build setting, or the development computer). */
export function defaultApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  const host = Constants.expoConfig?.hostUri?.split(":")[0]; // e.g. "192.168.1.3" (only while developing)
  return host && DEV_PORT ? `http://${host}:${DEV_PORT}` : "";
}

let current = defaultApiUrl();

/** The address used for every request right now. */
export const getApiUrl = () => current;

/** Call once at start-up: picks up an address saved in Settings. */
export async function initApiUrl(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    const n = saved ? normalizeApiUrl(saved) : null;
    if (n) current = n;
  } catch {
    // keep the default
  }
}

/** Saves the address typed in Settings. An empty text goes back to the address that came with the app. */
export async function saveApiUrl(input: string): Promise<string | null> {
  if (!input.trim()) {
    current = defaultApiUrl();
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
    return current;
  }
  const n = normalizeApiUrl(input);
  if (!n) return null;
  current = n;
  await AsyncStorage.setItem(STORAGE_KEY, n).catch(() => undefined);
  return n;
}

/**
 * Other places the backend is likely to be, tried automatically when the current address does not answer.
 * Nothing here is hardcoded: the list is built from the build settings and from where the app is running.
 *  - the server the app was built for (EXPO_PUBLIC_API_URL), in case a saved address went stale
 *  - while developing only, and only when EXPO_PUBLIC_API_PORT is set: the computer that serves this page (browser) or
 *    this Expo session (Expo Go), and EXPO_PUBLIC_API_HOST if set. An installed app never guesses these.
 */
export function fallbackApiUrls(): string[] {
  const out: string[] = [];
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (configured) out.push(configured);

  if (__DEV__ && DEV_PORT) {
    if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.hostname) {
      const scheme = window.location.protocol === "https:" ? "https" : "http";
      out.push(`${scheme}://${window.location.hostname}:${DEV_PORT}`);
    }
    const host = Constants.expoConfig?.hostUri?.split(":")[0];
    if (host) out.push(`http://${host}:${DEV_PORT}`);
    if (DEV_HOST) out.push(`http://${DEV_HOST}:${DEV_PORT}`);
  }
  return [...new Set(out)].filter((u) => u !== current);
}

/** An alternative worked: use it from now on and remember it. */
export async function adoptApiUrl(url: string): Promise<void> {
  current = url;
  await AsyncStorage.setItem(STORAGE_KEY, url).catch(() => undefined);
}

export const POLL_MS = 30_000;
