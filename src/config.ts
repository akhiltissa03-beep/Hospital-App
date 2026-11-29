/** Address of the LifeLine backend. It must be provided before the app is built. */
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ?? "";

if (!configuredApiUrl) {
  throw new Error("EXPO_PUBLIC_API_URL is required. Set it in .env or as an EAS environment variable.");
}

/** Address of the maps service used for directions (EXPO_PUBLIC_MAPS_URL). Empty = the Navigate button does nothing. */
export const MAPS_URL = (process.env.EXPO_PUBLIC_MAPS_URL ?? "").trim().replace(/\/+$/, "");

export const getApiUrl = (): string => configuredApiUrl;

export const POLL_MS = 30_000;
