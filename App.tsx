import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchAvailability, type Summary } from "./src/api";
import { I18nProvider, useI18n } from "./src/I18nProvider";
import ErrorBoundary from "./src/components/ErrorBoundary";
import AppFooter from "./src/components/AppFooter";
import FacilityCard from "./src/components/FacilityCard";
import FilterDrawer from "./src/components/FilterDrawer";
import { Ionicons, MaterialCommunityIcons, ResourceIcon } from "./src/icons";
import LocationPrompt from "./src/components/LocationPrompt";
import ServerAddress from "./src/components/ServerAddress";
import SettingsScreen from "./src/components/SettingsScreen";
import { POLL_MS, getApiUrl, initApiUrl } from "./src/config";
import { ThemeProvider, useTheme } from "./src/theme";
import { RESOURCE_KEY } from "./src/labels";
import { type Facility, type ResourceType } from "./src/types";

type Coords = { lat: number; lng: number };

const ASKED_KEY = "ll_location_asked";
// Browsers draw a white focus box around inputs; the rounded search bar already shows the field
const noOutline = Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null;
const PAGE = 20;
// One-tap resource filters under the search bar (the Filters button adds the blood group and "available only")
const CHIPS: (ResourceType | "ALL")[] = ["ALL", "ICU_BED", "BLOOD", "ANTIVENOM", "OXYGEN_BED", "HDU_BED", "VENTILATOR", "GENERAL_BED", "DIALYSIS"];
const MAX_POLL = 200;
const NO_STATS: Summary = { facilities: 0, available: 0, low: 0, full: 0, stale: 0 };

function Dashboard() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { t: tr, lang } = useI18n();

  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showLocPrompt, setShowLocPrompt] = useState(false);
  const [type, setType] = useState<ResourceType | "ALL">("ALL");
  const [group, setGroup] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [geoMsg, setGeoMsg] = useState("");
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [capped, setCapped] = useState(false);
  const [counts, setCounts] = useState<Summary>(NO_STATS);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const loadedRef = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Search box: wait until the user pauses typing before asking the server
  useEffect(() => {
    const id = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  /** Reload from the top. `keep` = refresh as many hospitals as are already on screen (auto-sync). */
  const load = useCallback(
    async (keep: boolean) => {
      const limit = keep ? Math.min(Math.max(loadedRef.current, PAGE), MAX_POLL) : PAGE;
      try {
        const json = await fetchAvailability({
          q: query || undefined,
          type: type === "ALL" ? undefined : type,
          subType: group || undefined,
          onlyAvailable,
          coords,
          lang,
          limit,
        });
        loadedRef.current = json.facilities.length;
        setFacilities(json.facilities);
        setHasMore(json.hasMore);
        if (json.total !== null) {
          setTotal(json.total);
          setCapped(json.totalCapped);
        }
        if (json.summary) setCounts(json.summary);
        setNow(Date.now());
        setError("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load data");
      } finally {
        setLoaded(true);
      }
    },
    [query, type, group, onlyAvailable, coords, lang],
  );

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const json = await fetchAvailability({
        q: query || undefined,
        type: type === "ALL" ? undefined : type,
        subType: group || undefined,
        onlyAvailable,
        coords,
        lang,
        limit: PAGE,
        offset: loadedRef.current,
      });
      setFacilities((prev) => {
        const seen = new Set(prev.map((f) => f.id));
        const next = [...prev, ...json.facilities.filter((f) => !seen.has(f.id))];
        loadedRef.current = next.length;
        return next;
      });
      setHasMore(json.hasMore);
    } catch {
      // keep what is on screen; the next pull-to-refresh retries
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, query, type, group, onlyAvailable, coords, lang]);

  // New search or filter: start again from the first page
  useEffect(() => {
    const first = setTimeout(() => load(false), 0);
    return () => clearTimeout(first);
  }, [load]);

  // Auto-sync every 30 s
  useEffect(() => {
    const id = setInterval(() => load(true), POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  /**
   * Sorts hospitals by distance from the user.
   * `silent` = only use the location if permission was already granted (no popup, no messages).
   */
  const locate = async (silent = false) => {
    if (!silent) setGeoMsg(tr("locating"));
    try {
      const perm = silent
        ? await Location.getForegroundPermissionsAsync()
        : await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        if (!silent) setGeoMsg(tr("locBlocked"));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setGeoMsg(tr("sortedByDistance"));
    } catch {
      if (!silent) setGeoMsg(tr("locFailed"));
    }
  };

  // First launch: ask once whether to use the current location. Later launches reuse it silently.
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const asked = await AsyncStorage.getItem(ASKED_KEY);
        if (!asked) setShowLocPrompt(true);
        else locate(true);
      } catch {
        locate(true);
      }
    }, 0);
    return () => clearTimeout(id);
    // Runs once on launch on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answerLocPrompt = async (allow: boolean) => {
    setShowLocPrompt(false);
    try {
      await AsyncStorage.setItem(ASKED_KEY, "1");
    } catch {}
    if (allow) locate();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  const shown = facilities;

  const stats = useMemo(
    () => [
      { label: tr("facilities"), value: total, suffix: capped ? "+" : "", color: t.text },
      { label: tr("available"), value: counts.available, suffix: "", color: t.onAvailTint },
      { label: tr("callToConfirm"), value: counts.stale, suffix: "", color: t.onWarnTint },
    ],
    [total, capped, counts, t.text, t.onAvailTint, t.onWarnTint, tr],
  );

  const activeFilters = (type !== "ALL" ? 1 : 0) + (group ? 1 : 0) + (onlyAvailable ? 1 : 0);
  const summary = [
    type !== "ALL" ? tr(RESOURCE_KEY[type]) : "",
    group,
    onlyAvailable ? tr("onlyAvailShort") : "",
  ]
    .filter(Boolean)
    .join(" · ");

  // Pinned at the top: only the app header (logo, 108 SOS, settings). Everything else scrolls with the list.
  const pinned = (
    <View style={[s.header, { backgroundColor: t.surface, borderBottomColor: t.border, paddingTop: insets.top + 12 }]}>
      <View style={s.logoRow}>
        <View style={[s.logo, { backgroundColor: t.primaryContainer }]}>
          <Ionicons name="heart" size={20} color={t.onPrimaryContainer} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={[s.brand, { color: t.text }]}>LifeLine</Text>
          <View style={s.locRow}>
            <Ionicons name="location" size={14} color={t.brandText} />
            <Text style={[s.loc, { color: t.brandText }]} numberOfLines={1}>{tr("district")}</Text>
          </View>
        </View>
      </View>
      <View style={s.headerActions}>
        <Pressable
          onPress={() => Linking.openURL("tel:108")}
          accessibilityLabel="Call 108 ambulance"
          style={({ pressed }) => [s.sos, { backgroundColor: t.critTint }, pressed && { opacity: 0.85 }]}
        >
          <MaterialCommunityIcons name="alarm-light-outline" size={16} color={t.onCritTint} />
          <Text style={[s.sosText, { color: t.onCritTint }]}>108 SOS</Text>
        </Pressable>
        <Pressable
          onPress={() => setSettingsOpen(true)}
          accessibilityLabel="Open settings"
          hitSlop={4}
          style={({ pressed }) => [s.iconBtn, { backgroundColor: t.cardAlt, borderColor: t.border }, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="settings-outline" size={20} color={t.text} />
        </Pressable>
      </View>
    </View>
  );

  // Scrolls with the list: heading, search, quick filters, the three counters, the location banner, messages.
  const listHeader = (
    <View style={s.intro}>
      <Text style={[s.heading, { color: t.text }]}>{tr("headline")}</Text>

      {/* Search on the left, all filters on the right */}
      <View style={s.searchRow}>
        <View style={[s.search, { backgroundColor: t.cardAlt, borderColor: t.border }]}>
          <Ionicons name="search" size={20} color={t.outline} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={tr("searchHospitals")}
            placeholderTextColor={t.outline}
            returnKeyType="search"
            autoCorrect={false}
            maxLength={80}
            style={[s.searchInput, { color: t.text }, noOutline]}
            accessibilityLabel={tr("searchHospitals")}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={10} accessibilityLabel={tr("clearSearch")}>
              <Ionicons name="close-circle" size={18} color={t.outline} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityLabel={tr("filters")}
          style={({ pressed }) => [s.iconBtn, { backgroundColor: t.cardAlt, borderColor: t.border }, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="options-outline" size={20} color={t.text} />
          {activeFilters > 0 && (
            <View style={[s.badge, { backgroundColor: t.primaryContainer }]}>
              <Text style={[s.badgeText, { color: t.onPrimaryContainer }]}>{activeFilters}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* One-tap resource filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} accessibilityRole="tablist">
        {CHIPS.map((c) => {
          const active = type === c;
          return (
            <Pressable
              key={c}
              onPress={() => {
                setType(c);
                if (c !== "BLOOD") setGroup("");
              }}
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                s.chip,
                active
                  ? { backgroundColor: t.primaryContainer }
                  : { backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border },
                pressed && { opacity: 0.85 },
              ]}
            >
              <ResourceIcon type={c} size={16} color={active ? t.onPrimaryContainer : t.brandText} />
              <Text style={[s.chipText, { color: active ? t.onPrimaryContainer : t.text }]}>
                {c === "ALL" ? tr("all") : tr(RESOURCE_KEY[c])}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Honest summary: three balanced tiles */}
      <View style={s.stats}>
        {stats.map((x) => (
          <View key={x.label} style={[s.stat, { backgroundColor: t.card, borderColor: t.border }]}>
            <Text style={[s.statValue, { color: x.color }]}>
              {x.value.toLocaleString()}
              {x.suffix}
            </Text>
            <Text style={[s.statLabel, { color: x.color }]} numberOfLines={2}>
              {x.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Location banner: an action, not a dead end */}
      {coords === null ? (
        <View style={[s.locBanner, { backgroundColor: t.cardAlt, borderColor: t.border }]}>
          <MaterialCommunityIcons name="crosshairs-gps" size={20} color={t.brandText} />
          <View style={{ flex: 1 }}>
            <Text style={[s.locTitle, { color: t.text }]}>{tr("locationTitle")}</Text>
            <Text style={[s.locHint, { color: t.muted }]}>{geoMsg || tr("locOffHint")}</Text>
          </View>
          <Pressable
            onPress={() => locate()}
            accessibilityLabel={tr("useMyLocation")}
            style={({ pressed }) => [s.enableBtn, { backgroundColor: t.primaryContainer }, pressed && { opacity: 0.85 }]}
          >
            <Text style={[s.enableText, { color: t.onPrimaryContainer }]}>{tr("nearMe")}</Text>
          </Pressable>
        </View>
      ) : geoMsg ? (
        <Text style={[s.note, { color: t.muted }]}>{geoMsg}</Text>
      ) : null}

      {summary ? <Text style={[s.note, { color: t.muted }]}>{tr("showing")}: {summary}</Text> : null}

      {error ? (
        <View style={[s.err, { backgroundColor: t.dangerSoft }]}>
          <Text style={{ color: t.danger, fontWeight: "700" }}>{tr("serverError")}</Text>
          <Text style={{ color: t.danger, marginTop: 4, fontSize: 12 }}>
            {error}. Trying {getApiUrl()}
          </Text>
          <Text style={{ color: t.text, marginTop: 10, fontSize: 13, fontWeight: "700" }}>Fix it here</Text>
          <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>
            Tap the box, paste the address of the LifeLine website, press Test, then Save.
          </Text>
          <View style={{ marginHorizontal: -14, marginBottom: -14 }}>
            <ServerAddress onChanged={() => load(false)} />
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[s.root, { backgroundColor: t.bg }]}>
      <StatusBar style={t.isDark ? "light" : "dark"} />
      {settingsOpen && <SettingsScreen onClose={() => setSettingsOpen(false)} />}
      {showLocPrompt && <LocationPrompt onAllow={() => answerLocPrompt(true)} onSkip={() => answerLocPrompt(false)} />}
      {menuOpen && (
        <FilterDrawer
          initial={{ type, group, onlyAvailable }}
          locationOn={coords !== null}
          locationMsg={geoMsg}
          onUseLocation={() => locate()}
          onClose={() => setMenuOpen(false)}
          onApply={(v) => {
            setType(v.type);
            setGroup(v.group);
            setOnlyAvailable(v.onlyAvailable);
          }}
        />
      )}
      {pinned}
      <FlatList
        style={{ flex: 1 }}
        data={shown}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={listHeader}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16 }}>
            <FacilityCard facility={item} now={now} origin={coords} />
          </View>
        )}
        ListEmptyComponent={
          loaded && !error ? (
            <View style={s.empty}>
              <Text style={{ fontSize: 32 }}>🔍</Text>
              <Text style={{ color: t.text, fontWeight: "700", marginTop: 6 }}>{tr("noFacilities")}</Text>
              <Text style={{ color: t.muted, textAlign: "center", marginTop: 4 }}>
                {tr("noFacilitiesHint")}
              </Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          <View>
            {shown.length > 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 8 }}>
                {loadingMore ? (
                  <ActivityIndicator color={t.brand} />
                ) : (
                  <Text style={[s.footer, { color: t.muted, marginTop: 0 }]}>
                    {tr("showingCount", { n: shown.length.toLocaleString(), total: total.toLocaleString() + (capped ? "+" : "") })}
                  </Text>
                )}
              </View>
            ) : null}
            <Text style={[s.footer, { color: t.muted }]}>{tr("disclaimer")}</Text>
            <AppFooter />
          </View>
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0d9488" />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </View>
  );
}

export default function App() {
  // Wait for a server address saved in Settings, so the first request already goes to the right place
  const [ready, setReady] = useState(false);
  useEffect(() => {
    initApiUrl().finally(() => setReady(true));
  }, []);
  if (!ready) return null;

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <Dashboard />
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  logo: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  brand: { fontSize: 16, fontWeight: "600", lineHeight: 20 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  loc: { fontSize: 12, lineHeight: 16 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  sos: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 99 },
  sosText: { fontSize: 12, fontWeight: "600", letterSpacing: 0.2 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -6, right: -6, minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { fontSize: 11, fontWeight: "800" },

  intro: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, gap: 16 },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: "700", letterSpacing: -0.25 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  search: { flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
  chips: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 4 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 99 },
  chipText: { fontSize: 12, fontWeight: "600", letterSpacing: 0.2 },

  stats: { flexDirection: "row", alignItems: "stretch", gap: 8 },
  stat: { flex: 1, justifyContent: "space-between", gap: 4, borderRadius: 16, borderWidth: 1, padding: 12 },
  statValue: { fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.2 },
  statLabel: { fontSize: 12, lineHeight: 16 },

  locBanner: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  locTitle: { fontSize: 12, fontWeight: "600", lineHeight: 16 },
  locHint: { fontSize: 12, lineHeight: 16 },
  enableBtn: { minHeight: 36, paddingHorizontal: 14, borderRadius: 99, alignItems: "center", justifyContent: "center" },
  enableText: { fontSize: 12, fontWeight: "600" },

  note: { fontSize: 12 },
  err: { padding: 12, borderRadius: 12 },
  empty: { alignItems: "center", padding: 32 },
  footer: { fontSize: 12, textAlign: "center", paddingHorizontal: 24, marginTop: 8 },
});
