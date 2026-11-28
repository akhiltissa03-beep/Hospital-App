import { adoptApiUrl, fallbackApiUrls, getApiUrl } from "./config";
import type { Facility, ResourceType } from "./types";

export interface AvailabilityQuery {
  q?: string;
  type?: ResourceType;
  subType?: string;
  onlyAvailable?: boolean;
  coords?: { lat: number; lng: number } | null;
  /** language of the hospital names and addresses ("en" = as stored) */
  lang?: string;
  limit?: number;
  offset?: number;
}

export interface Summary {
  facilities: number;
  available: number;
  low: number;
  full: number;
  stale: number;
}

export interface AvailabilityPage {
  generatedAt: string;
  facilities: Facility[];
  hasMore: boolean;
  /** matches for the current search (first page only) */
  total: number | null;
  /** the real number of matches is higher than `total` */
  totalCapped: boolean;
  /** district counters (first page only) */
  summary: Summary | null;
}

export async function fetchAvailability(q: AvailabilityQuery): Promise<AvailabilityPage> {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.type) p.set("type", q.type);
  if (q.type === "BLOOD" && q.subType) p.set("subType", q.subType);
  if (q.onlyAvailable) p.set("available", "1");
  if (q.lang && q.lang !== "en") p.set("lang", q.lang);
  if (q.coords) {
    p.set("lat", String(q.coords.lat));
    p.set("lng", String(q.coords.lng));
  }
  p.set("limit", String(q.limit ?? 20));
  p.set("offset", String(q.offset ?? 0));

  const ask = async (base: string, ms: number): Promise<AvailabilityPage> => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(`${base}/api/availability?${p}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  };

  const others = fallbackApiUrls();
  try {
    // An https address is a hosted server: on a free plan it may need up to a minute to wake up after being idle.
    const url = getApiUrl();
    if (!url) throw new Error("The server address is not set. Set EXPO_PUBLIC_API_URL in .env, or type it in Settings > Server address");
    return await ask(url, url.startsWith("https:") ? 60_000 : others.length ? 10_000 : 20_000);
  } catch (e) {
    // The saved or built-in address does not answer (for example the computer got a new Wi-Fi address).
    // Try the likely alternatives; if one works, keep using it.
    for (const alt of others) {
      try {
        const page = await ask(alt, 6_000);
        await adoptApiUrl(alt);
        return page;
      } catch {
        // try the next one
      }
    }
    throw e;
  }
}
