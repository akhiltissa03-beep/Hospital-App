import { useState } from "react";
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MAPS_URL } from "../config";
import { useI18n } from "../I18nProvider";
import { Ionicons, MaterialCommunityIcons, ResourceIcon } from "../icons";
import { RESOURCE_KEY, STATUS_KEY, TYPE_KEY } from "../labels";
import { MONO, STATUS, statusRank, useTheme } from "../theme";
import type { Facility, Status } from "../types";

type Tr = ReturnType<typeof useI18n>["t"];

function timeAgo(iso: string, now: number, tr: Tr): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return tr("justNow");
  if (mins < 60) return tr("minAgo", { n: mins });
  const h = Math.floor(mins / 60);
  return h < 24 ? tr("hAgo", { n: h }) : tr("dAgo", { n: Math.floor(h / 24) });
}

export default function FacilityCard({
  facility: f,
  now,
  origin,
}: {
  facility: Facility;
  now: number;
  /** User's current location, when known. Otherwise Google Maps uses "Your location". */
  origin?: { lat: number; lng: number } | null;
}) {
  const t = useTheme();
  const { t: tr } = useI18n();
  const items = [...f.inventory].sort(
    (a, b) => statusRank(a.status) - statusRank(b.status) || b.available - a.available,
  );
  const best = items.reduce(
    (acc, i) => (statusRank(i.status) < statusRank(acc) ? i.status : acc),
    "UNKNOWN" as Facility["inventory"][number]["status"],
  );
  // The status pill: green when something is available, amber for few left / not updated, red when full
  const pill = {
    AVAILABLE: { bg: t.availTint, fg: t.onAvailTint, icon: "checkmark-circle-outline" },
    LOW: { bg: t.warnTint, fg: t.onWarnTint, icon: "alert-circle-outline" },
    FULL: { bg: t.critTint, fg: t.onCritTint, icon: "close-circle-outline" },
    UNKNOWN: { bg: t.warnTint, fg: t.onWarnTint, icon: "time-outline" },
  }[best] as { bg: string; fg: string; icon: "checkmark-circle-outline" };
  const pillText = best === "UNKNOWN" ? tr("callToConfirm") : tr(STATUS_KEY[best]);

  const [bloodOpen, setBloodOpen] = useState(false);
  const blood = items.filter((i) => i.resourceType === "BLOOD");
  const rest = items.filter((i) => i.resourceType !== "BLOOD");
  const bloodUnits = blood.reduce((n, i) => n + i.available, 0);
  const bloodStale = blood.length > 0 && blood.every((i) => i.status === "UNKNOWN");
  const bloodStatus: Status = bloodStale ? "UNKNOWN" : bloodUnits === 0 ? "FULL" : blood.some((i) => i.status === "LOW") ? "LOW" : "AVAILABLE";
  const bloodNewest = blood.reduce<string | null>((a, i) => (!a || i.lastUpdatedAt > a ? i.lastUpdatedAt : a), null);
  const newest = items.reduce<string | null>((a, i) => (!a || i.lastUpdatedAt > a ? i.lastUpdatedAt : a), null);

  const call = (n: string) => Linking.openURL(`tel:${n}`);
  // Directions from the user's current location to the hospital (shown by name and address).
  const navigate = () => {
    const dest = encodeURIComponent(`${f.name}, ${f.address}`);
    const from = origin ? `&origin=${origin.lat},${origin.lng}` : "";
    if (MAPS_URL) Linking.openURL(`${MAPS_URL}/dir/?api=1${from}&destination=${dest}&travelmode=driving`);
  };

  return (
    <View style={[s.card, { backgroundColor: t.card, borderColor: t.border }]}>
      <View style={s.head}>
        <View style={s.titleRow}>
          <Text style={[s.name, { color: t.text }]}>{f.name}</Text>
          <View style={[s.pill, { backgroundColor: pill.bg }]}>
            <Ionicons name={pill.icon} size={14} color={pill.fg} />
            <Text style={[s.pillText, { color: pill.fg }]}>{pillText}</Text>
          </View>
        </View>
        <Text style={[s.sub, { color: t.muted }]}>
          {tr(TYPE_KEY[f.type])} · {f.address}
          {f.distanceKm !== null ? ` · ${f.distanceKm < 0.1 ? "< 100 m" : `${f.distanceKm.toFixed(1)} km`}` : ""}
        </Text>
        <View style={s.metaRow}>
          <View style={[s.verify, { backgroundColor: f.verified ? t.availTint : t.cardAlt }]}>
            <Ionicons
              name={f.verified ? "checkmark-circle" : "shield-outline"}
              size={14}
              color={f.verified ? t.onAvailTint : t.muted}
            />
            <Text style={[s.verifyText, { color: f.verified ? t.onAvailTint : t.muted }]}>
              {f.verified ? tr("verified") : tr("notVerified")}
            </Text>
          </View>
          {newest ? (
            <Text style={[s.mono, { color: t.outline, fontFamily: MONO }]} numberOfLines={1}>
              {tr("updated", { t: timeAgo(newest, now, tr) })}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={s.grid}>
        {rest.map((i) => {
          const st = STATUS[i.status];
          const stale = i.status === "UNKNOWN";
          const pct = i.total ? Math.max(i.available > 0 ? 4 : 0, (i.available / i.total) * 100) : 0;
          return (
            <View
              key={i.resourceType + (i.subType ?? "")}
              style={[s.tile, { backgroundColor: t.cardAlt, opacity: stale ? 0.85 : 1 }]}
            >
              <View style={s.tileName}>
                <ResourceIcon type={i.resourceType} size={15} color={t.brandText} />
                <Text style={[s.tileLabel, { color: t.muted }]} numberOfLines={1}>
                  {tr(RESOURCE_KEY[i.resourceType])}
                  {i.subType ? ` ${i.subType}` : ""}
                </Text>
              </View>
              <View>
                <Text style={{ color: stale ? t.muted : t.text }}>
                  <Text style={s.count}>{i.available}</Text>
                  <Text style={[s.tiny, { color: t.outline }]}> / {i.total}</Text>
                </Text>
                <View style={[s.track, { backgroundColor: t.border }]}>
                  <View style={[s.fill, { width: `${pct}%`, backgroundColor: st.color }]} />
                </View>
              </View>
            </View>
          );
        })}

        {blood.length > 0 && (
          <Pressable
            onPress={() => setBloodOpen(true)}
            accessibilityLabel={tr("bloodGroup")}
            style={({ pressed }) => [s.tile, { backgroundColor: t.cardAlt, opacity: bloodStale ? 0.85 : pressed ? 0.8 : 1 }]}
          >
            <View style={s.tileName}>
              <ResourceIcon type="BLOOD" size={15} color={t.brandText} />
              <Text style={[s.tileLabel, { color: t.muted }]} numberOfLines={1}>
                {tr(RESOURCE_KEY.BLOOD)}
              </Text>
              <Ionicons name="chevron-forward" size={12} color={t.outline} />
            </View>
            <View>
              <Text style={{ color: bloodStale ? t.muted : t.text }} numberOfLines={1}>
                <Text style={s.count}>{bloodUnits}</Text>
                <Text style={[s.tiny, { color: t.outline }]}> {tr("bloodUnits", { n: "" }).trim().split(/\s+/)[0]}</Text>
              </Text>
              <View style={[s.track, { backgroundColor: t.border }]}>
                <View style={[s.fill, { width: "100%", backgroundColor: STATUS[bloodStatus].color }]} />
              </View>
            </View>
          </Pressable>
        )}
      </View>

      <Modal visible={bloodOpen} transparent animationType="fade" onRequestClose={() => setBloodOpen(false)}>
        <Pressable style={s.scrim} onPress={() => setBloodOpen(false)}>
          <Pressable style={[s.sheet, { backgroundColor: t.card, borderColor: t.border }]} onPress={() => {}}>
            <View style={s.sheetHead}>
              <View style={{ flex: 1 }}>
                <Text style={[s.sheetTitle, { color: t.text }]}>{tr(RESOURCE_KEY.BLOOD)}</Text>
                <Text style={[s.sub, { color: t.muted }]} numberOfLines={1}>{f.name}</Text>
              </View>
              <Pressable onPress={() => setBloodOpen(false)} hitSlop={12} accessibilityLabel="Close">
                <Ionicons name="close" size={24} color={t.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={s.sheetGrid}>
              {blood.map((i) => {
                const st = STATUS[i.status];
                const pct = i.total ? Math.max(i.available > 0 ? 4 : 0, (i.available / i.total) * 100) : 0;
                return (
                  <View key={i.subType} style={[s.bTile, { backgroundColor: t.cardAlt }]}>
                    <Text style={[s.tileLabel, { color: t.brandText }]}>{i.subType}</Text>
                    <Text style={{ color: t.text }}>
                      <Text style={s.count}>{i.available}</Text>
                      <Text style={[s.tiny, { color: t.outline }]}> / {i.total}</Text>
                    </Text>
                    <View style={[s.track, { backgroundColor: t.border }]}>
                      <View style={[s.fill, { width: `${pct}%`, backgroundColor: st.color }]} />
                    </View>
                  </View>
                );
              })}
            </ScrollView>
            {bloodNewest ? (
              <Text style={[s.mono, { color: t.outline, marginTop: 10, textAlign: "center", fontFamily: MONO }]}>
                {tr("updated", { t: timeAgo(bloodNewest, now, tr) })}
              </Text>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <View style={s.actions}>
        <Pressable
          onPress={() => call(f.phone)}
          style={({ pressed }) => [s.btn, { backgroundColor: t.primaryContainer }, pressed && { opacity: 0.85 }]}
          accessibilityLabel={`Call ${f.name}`}
        >
          <Ionicons name="call-outline" size={18} color={t.onPrimaryContainer} />
          <Text style={[s.btnText, { color: t.onPrimaryContainer }]}>{tr("call")}</Text>
        </Pressable>
        <Pressable
          onPress={navigate}
          style={({ pressed }) => [s.btn, { backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border }, pressed && { opacity: 0.8 }]}
          accessibilityLabel={`Navigate to ${f.name}`}
        >
          <Ionicons name="navigate-outline" size={18} color={t.text} />
          <Text style={[s.btnText, { color: t.text }]}>{tr("navigate")}</Text>
        </Pressable>
      </View>
      {f.altPhone ? (
        <Pressable
          onPress={() => call(f.altPhone!)}
          accessibilityLabel={`Call alternative number ${f.altPhone}`}
          style={({ pressed }) => [s.altBtn, { backgroundColor: t.surface }, pressed && { opacity: 0.8 }]}
        >
          <MaterialCommunityIcons name="phone-forward-outline" size={16} color={t.brandText} />
          <Text style={[s.altLabel, { color: t.muted }]}>{tr("alternative")}:</Text>
          <Text style={[s.altNumber, { color: t.text, fontFamily: MONO }]}>{f.altPhone}</Text>
          <View style={{ flex: 1 }} />
          <Ionicons name="chevron-forward" size={16} color={t.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12, marginBottom: 12 },
  head: { gap: 4 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: "600", lineHeight: 22, letterSpacing: -0.1 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, flexShrink: 0, maxWidth: "45%" },
  pillText: { fontSize: 12, fontWeight: "600", flexShrink: 1 },
  sub: { fontSize: 12, lineHeight: 16 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 4 },
  verify: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99 },
  verifyText: { fontSize: 12, fontWeight: "600" },
  mono: { fontSize: 12, flexShrink: 1 },
  grid: { gap: 8, flexDirection: "row", flexWrap: "wrap" },
  tile: { width: "31.5%", flexGrow: 1, minHeight: 78, borderRadius: 12, padding: 8, justifyContent: "space-between", gap: 4 },
  tileName: { flexDirection: "row", alignItems: "center", gap: 4 },
  tileLabel: { fontSize: 12, fontWeight: "600", flexShrink: 1 },
  count: { fontSize: 16, fontWeight: "600" },
  tiny: { fontSize: 12 },
  track: { height: 4, borderRadius: 2, overflow: "hidden", marginTop: 4 },
  fill: { height: "100%", borderRadius: 2 },
  actions: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 44, borderRadius: 12, paddingHorizontal: 16 },
  btnText: { fontWeight: "600", fontSize: 14 },
  altBtn: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  altLabel: { fontSize: 12 },
  altNumber: { fontSize: 12, fontWeight: "500" },
  scrim: { flex: 1, backgroundColor: "#000000aa", justifyContent: "center", padding: 20 },
  sheet: { borderRadius: 20, borderWidth: 1, padding: 16, maxHeight: "80%" },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  sheetTitle: { fontSize: 18, fontWeight: "600", lineHeight: 24, marginBottom: 2 }, // no flex: it sits in a column
  sheetGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bTile: { width: "31.5%", borderRadius: 12, padding: 10, gap: 5 },
});
