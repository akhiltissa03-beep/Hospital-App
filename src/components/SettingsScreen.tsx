import Constants from "expo-constants";
import type { ReactNode } from "react";
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COMPANY, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_DISPLAY } from "../company";
import { useI18n } from "../I18nProvider";
import { Ionicons, MaterialCommunityIcons } from "../icons";
import { HELP_KEY } from "../labels";
import { MONO, useTheme, useThemeMode } from "../theme";
import { HELPLINES } from "../types";
import AppFooter from "./AppFooter";
import LanguagePicker from "./LanguagePicker";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
type McIconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Icon and colour of each emergency helpline. Red = ambulance / police, amber = poison, green = blood. */
const HELP_STYLE: Record<string, { icon: McIconName; tone: "crit" | "warn" | "ok"; pill?: boolean }> = {
  "108": { icon: "alarm-light-outline", tone: "crit", pill: true },
  "112": { icon: "shield-plus-outline", tone: "crit", pill: true },
  "1800116117": { icon: "snake", tone: "warn" },
  "104": { icon: "water", tone: "ok" },
};

/** 1800116117 -> 1800-116-117 */
const readable = (n: string) => (n.length > 6 ? `${n.slice(0, 4)}-${n.slice(4, 7)}-${n.slice(7)}` : n);

/** A row of a grouped list: small icon square, title, optional detail, chevron. */
function ListRow({
  icon,
  title,
  sub,
  mono,
  onPress,
  last,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  mono?: boolean;
  onPress?: () => void;
  last?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        s.row,
        !last && { borderBottomWidth: 1, borderBottomColor: t.border },
        pressed && { backgroundColor: t.cardAlt },
      ]}
    >
      <View style={[s.rowIcon, { backgroundColor: t.cardAlt }]}>
        <Ionicons name={icon} size={18} color={t.brandText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.rowTitle, { color: t.text }]}>{title}</Text>
        {sub ? <Text style={[s.rowSub, { color: t.muted }, mono && { fontFamily: MONO }]}>{sub}</Text> : null}
      </View>
      {onPress && <Ionicons name="chevron-forward" size={20} color={t.outline} />}
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={s.section}>
      <Text style={[s.sectionTitle, { color: t.muted }]}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

/** One card that groups several rows. */
function Group({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={[s.group, { backgroundColor: t.card, borderColor: t.border }]}>{children}</View>;
}

/** Full-screen Settings & Helplines: identity, emergency helplines, support, preferences and the app version. */
export default function SettingsScreen({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const { setMode } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { t: tr } = useI18n();
  const version = Constants.expoConfig?.version ?? "1.0.0";

  const open = (url: string) => Linking.openURL(url).catch(() => {});

  const companyRows: { icon: IconName; value: string; url?: string }[] = [
    { icon: "location-outline" as IconName, value: COMPANY.address },
    { icon: "call-outline" as IconName, value: COMPANY.phone, url: `tel:${COMPANY.phone}` },
    { icon: "mail-outline" as IconName, value: COMPANY.email, url: `mailto:${COMPANY.email}` },
    {
      icon: "globe-outline" as IconName,
      value: COMPANY.website,
      url: COMPANY.website.startsWith("http") ? COMPANY.website : `https://${COMPANY.website}`,
    },
  ].filter((r) => r.value);

  const openChat = () => {
    if (!SUPPORT_EMAIL) return Alert.alert(tr("chats"), tr("supportNotSet"));
    open(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("LifeLine support")}`);
  };

  const tone = {
    crit: { bg: t.critTint, fg: t.onCritTint },
    warn: { bg: t.warnTint, fg: t.onWarnTint },
    ok: { bg: t.availTint, fg: t.onAvailTint },
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[s.root, { backgroundColor: t.bg }]}>
        <View style={[s.header, { backgroundColor: t.surface, borderBottomColor: t.border, paddingTop: insets.top + 12 }]}>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Back"
            style={({ pressed }) => [s.back, { backgroundColor: t.cardAlt, borderColor: t.border }, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="arrow-back" size={20} color={t.text} />
          </Pressable>
          <Text style={[s.title, { color: t.text }]}>{tr("settings")}</Text>
        </View>

        <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 32 }]}>
          {/* App identity */}
          <View style={[s.identity, { backgroundColor: t.card, borderColor: t.border }]}>
            <View style={[s.logo, { backgroundColor: t.primaryContainer }]}>
              <Ionicons name="heart" size={22} color={t.onPrimaryContainer} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.brand, { color: t.text }]}>{COMPANY.name}</Text>
              <Text style={[s.rowSub, { color: t.muted }]}>{tr("district")}</Text>
            </View>
            <View style={[s.live, { backgroundColor: t.availTint }]}>
              <Text style={[s.liveText, { color: t.onAvailTint }]}>24/7 {tr("live")}</Text>
            </View>
          </View>

          {companyRows.length > 0 && (
            <Section title={tr("company")}>
              <Group>
                {companyRows.map((r, i) => (
                  <ListRow
                    key={r.icon}
                    icon={r.icon}
                    title={r.value}
                    onPress={r.url ? () => open(r.url!) : undefined}
                    last={i === companyRows.length - 1}
                  />
                ))}
              </Group>
            </Section>
          )}

          {/* Emergency helplines: high-visibility call cards */}
          <Section title={`24/7 ${tr("emergencyHelplines")}`}>
            <View style={{ gap: 8 }}>
              {HELPLINES.map((h) => {
                const st = HELP_STYLE[h.number] ?? { icon: "phone" as McIconName, tone: "ok" as const };
                const c = tone[st.tone];
                return (
                  <Pressable
                    key={h.number}
                    onPress={() => open(`tel:${h.number}`)}
                    accessibilityLabel={`${tr("call")} ${h.number}`}
                    style={({ pressed }) => [s.helpCard, { backgroundColor: t.card, borderColor: t.border }, pressed && { backgroundColor: t.cardAlt }]}
                  >
                    <View style={[s.helpIcon, { backgroundColor: c.bg }]}>
                      <MaterialCommunityIcons name={st.icon} size={20} color={c.fg} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.rowTitle, { color: t.text }]}>{tr(HELP_KEY[h.number])}</Text>
                      <Text style={[s.rowSub, { color: t.muted, fontFamily: MONO }]}>{readable(h.number)}</Text>
                    </View>
                    {st.pill ? (
                      <View style={[s.callPill, { backgroundColor: c.bg }]}>
                        <Text style={[s.callPillText, { color: c.fg }]}>
                          {tr("call")} {h.number}
                        </Text>
                      </View>
                    ) : (
                      <Ionicons name="call-outline" size={20} color={t.brandText} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Section>

          <Section title={tr("contactUs")}>
            <Group>
              <ListRow
                icon="call-outline"
                title={tr("supportTeam")}
                sub={SUPPORT_PHONE_DISPLAY}
                mono
                onPress={() => open(`tel:${SUPPORT_PHONE}`)}
              />
              <ListRow
                icon="mail-outline"
                title={tr("supportTeam")}
                sub={SUPPORT_EMAIL}
                onPress={() => open(`mailto:${SUPPORT_EMAIL}`)}
              />
              <ListRow icon="chatbubbles-outline" title={tr("chats")} sub={tr("chatsHint")} onPress={openChat} last />
            </Group>
          </Section>

          <Section title={tr("darkMode")}>
            <Group>
              <View style={s.prefRow}>
                <View style={s.prefLeft}>
                  <View style={[s.rowIcon, { backgroundColor: t.cardAlt }]}>
                    <Ionicons name={t.isDark ? "moon-outline" : "sunny-outline"} size={18} color={t.brandText} />
                  </View>
                  <Text style={[s.rowTitle, { color: t.text }]}>{tr("darkMode")}</Text>
                </View>
                <Switch
                  value={t.isDark}
                  onValueChange={(v) => setMode(v ? "dark" : "light")}
                  trackColor={{ true: t.primaryContainer, false: t.border }}
                  thumbColor={t.isDark ? t.text : "#ffffff"}
                  accessibilityLabel={tr("darkMode")}
                />
              </View>
            </Group>
          </Section>

          <Section title={tr("language")}>
            <Group>
              <View style={s.langRow}>
                <LanguagePicker />
              </View>
            </Group>
          </Section>

          <Text style={[s.version, { color: t.outline, fontFamily: MONO }]}>
            {tr("appVersion")} {version}
          </Text>
          <AppFooter />
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  back: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.2 },
  content: { paddingHorizontal: 16, paddingTop: 16, gap: 24 },

  identity: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  logo: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  brand: { fontSize: 16, lineHeight: 22, fontWeight: "600" },
  live: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99 },
  liveText: { fontSize: 12, fontWeight: "600" },

  section: { gap: 8 },
  sectionTitle: { fontSize: 12, lineHeight: 16, fontWeight: "600", letterSpacing: 0.4 },
  group: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },

  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  rowSub: { fontSize: 12, lineHeight: 16 },

  helpCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  helpIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  callPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99 },
  callPillText: { fontSize: 12, fontWeight: "600" },

  prefRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 12 },
  prefLeft: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  langRow: { padding: 12 },

  version: { textAlign: "center", fontSize: 12, marginTop: 4 },
});
