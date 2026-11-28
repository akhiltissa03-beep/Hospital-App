import { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "../I18nProvider";
import { Ionicons, MaterialCommunityIcons, ResourceIcon } from "../icons";
import { RESOURCE_KEY } from "../labels";
import { useTheme } from "../theme";
import { BLOOD_GROUPS, RESOURCES, type ResourceType } from "../types";

export interface FilterValues {
  type: ResourceType | "ALL";
  group: string;
  onlyAvailable: boolean;
}

const DEFAULTS: FilterValues = { type: "ALL", group: "", onlyAvailable: false };
const NEEDS: (ResourceType | "ALL")[] = ["ALL", ...(Object.keys(RESOURCES) as ResourceType[])];
const native = Platform.OS !== "web";

/**
 * Bottom sheet opened from the filter button. Choices are collected here and applied together
 * with "Show results"; closing the sheet any other way leaves the list as it was.
 */
export default function FilterDrawer({
  initial,
  locationOn,
  locationMsg,
  onUseLocation,
  onApply,
  onClose,
}: {
  initial: FilterValues;
  locationOn: boolean;
  locationMsg: string;
  onUseLocation: () => void;
  onApply: (v: FilterValues) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const [d, setD] = useState<FilterValues>(initial);
  const [y] = useState(() => new Animated.Value(height));

  useEffect(() => {
    Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: native }).start();
  }, [y]);

  const close = (after?: () => void) =>
    Animated.timing(y, { toValue: height, duration: 180, useNativeDriver: native }).start(() => {
      after?.();
      onClose();
    });

  const apply = () => {
    onApply(d);
    close();
  };

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => close()}>
      <View style={s.root}>
        {/* Tap above the sheet to close */}
        <Pressable style={s.scrim} onPress={() => close()} accessibilityLabel="Close filters" />

        <Animated.View
          accessibilityViewIsModal
          style={[
            s.sheet,
            { backgroundColor: t.surface, borderColor: t.border, maxHeight: height * 0.92, transform: [{ translateY: y }] },
          ]}
        >
          <View style={s.handleWrap}>
            <View style={[s.handle, { backgroundColor: t.border }]} />
          </View>

          <View style={[s.head, { borderBottomColor: t.border }]}>
            <Text style={[s.title, { color: t.text }]}>{tr("filters")}</Text>
            <Pressable
              onPress={() => close()}
              accessibilityLabel="Close filters"
              style={({ pressed }) => [s.closeBtn, { backgroundColor: t.cardAlt, borderColor: t.border }, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="close" size={20} color={t.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
            <View style={s.section}>
              <Text style={[s.label, { color: t.muted }]}>{tr("whatNeed").toUpperCase()}</Text>
              <View style={s.grid}>
                {NEEDS.map((c) => {
                  const active = d.type === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setD({ ...d, type: c, group: c === "BLOOD" ? d.group : "" })}
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        s.need,
                        active
                          ? { backgroundColor: t.primaryContainer }
                          : { backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <ResourceIcon type={c} size={20} color={active ? t.onPrimaryContainer : t.brandText} />
                      <Text style={[s.needText, { color: active ? t.onPrimaryContainer : t.text }]} numberOfLines={1}>
                        {c === "ALL" ? tr("all") : tr(RESOURCE_KEY[c])}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {d.type === "BLOOD" && (
              <View style={s.section}>
                <Text style={[s.label, { color: t.muted }]}>{tr("bloodGroup").toUpperCase()}</Text>
                <View style={s.groups}>
                  {["", ...BLOOD_GROUPS].map((g) => {
                    const active = d.group === g;
                    return (
                      <Pressable
                        key={g || "any"}
                        onPress={() => setD({ ...d, group: g })}
                        accessibilityState={{ selected: active }}
                        style={[s.group, active ? { backgroundColor: t.primaryContainer } : { backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border }]}
                      >
                        <Text style={{ color: active ? t.onPrimaryContainer : t.text, fontWeight: "600", fontSize: 12 }}>
                          {g || tr("anyGroup")}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={s.section}>
              <Text style={[s.label, { color: t.muted }]}>{tr("availabilityTitle").toUpperCase()}</Text>
              <View style={[s.row, { backgroundColor: t.card, borderColor: t.border }]}>
                <Text style={[s.rowTitle, { color: t.text, flex: 1 }]}>{tr("onlyAvail")}</Text>
                <Switch
                  value={d.onlyAvailable}
                  onValueChange={(v) => setD({ ...d, onlyAvailable: v })}
                  trackColor={{ false: t.border, true: t.primaryContainer }}
                  thumbColor={t.isDark ? t.text : "#ffffff"}
                  accessibilityLabel={tr("onlyAvail")}
                />
              </View>
            </View>

            <View style={s.section}>
              <Text style={[s.label, { color: t.muted }]}>{tr("locationTitle").toUpperCase()}</Text>
              <View style={[s.row, { backgroundColor: t.card, borderColor: t.border }]}>
                <MaterialCommunityIcons name="crosshairs-gps" size={20} color={t.brandText} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.rowTitle, { color: t.text }]}>{tr("nearMe")}</Text>
                  <Text style={[s.rowHint, { color: t.muted }]}>
                    {locationOn ? tr("locOn") : locationMsg || tr("locOffHint")}
                  </Text>
                </View>
                <Pressable
                  onPress={onUseLocation}
                  style={({ pressed }) => [
                    s.locBtn,
                    { backgroundColor: locationOn ? t.availTint : t.primaryContainer },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={{ color: locationOn ? t.onAvailTint : t.onPrimaryContainer, fontWeight: "600", fontSize: 12, textAlign: "center" }}>
                    {locationOn ? tr("update") : tr("useMyLocation")}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>

          {/* Always visible, never clipped */}
          <View style={[s.footer, { borderTopColor: t.border, paddingBottom: insets.bottom + 12 }]}>
            <Pressable
              onPress={() => setD(DEFAULTS)}
              style={({ pressed }) => [s.btn, { flex: 1, backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border }, pressed && { opacity: 0.8 }]}
            >
              <Text style={[s.btnText, { color: t.text }]}>{tr("reset")}</Text>
            </Pressable>
            <Pressable
              onPress={apply}
              style={({ pressed }) => [s.btn, { flex: 2, backgroundColor: t.primaryContainer }, pressed && { opacity: 0.85 }]}
            >
              <Text style={[s.btnText, { color: t.onPrimaryContainer }]}>{tr("showResults")}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#000000aa" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, width: "100%", maxWidth: 560, alignSelf: "center", overflow: "hidden" },
  handleWrap: { alignItems: "center", paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.2 },
  closeBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: 16, paddingVertical: 16, gap: 24 },
  section: { gap: 12 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600", letterSpacing: 0.4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  need: { width: "31.5%", flexGrow: 1, minHeight: 68, padding: 8, borderRadius: 12, alignItems: "center", justifyContent: "center", gap: 4 },
  needText: { fontSize: 12, fontWeight: "600", textAlign: "center" },
  groups: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  group: { minWidth: 52, alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  rowTitle: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  rowHint: { fontSize: 12, lineHeight: 16 },
  locBtn: { minHeight: 36, borderRadius: 12, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", maxWidth: "42%" },
  footer: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  btn: { minHeight: 44, borderRadius: 12, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  btnText: { fontWeight: "600", fontSize: 14 },
});
