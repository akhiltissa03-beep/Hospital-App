import { StyleSheet, Text, View } from "react-native";
import { COMPANY } from "../company";
import { useI18n } from "../I18nProvider";
import { useTheme } from "../theme";

/** Copyright line shown at the bottom of the list and in Settings. */
export default function AppFooter() {
  const t = useTheme();
  const { t: tr } = useI18n();
  const year = new Date().getFullYear();

  return (
    <View style={[s.wrap, { borderTopColor: t.border }]}>
      <Text style={[s.copy, { color: t.muted }]}>
        © {year} <Text style={[s.strong, { color: t.text }]}>{COMPANY.name}</Text>. {tr("rights")}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, marginTop: 20, paddingTop: 16, paddingHorizontal: 24 },
  copy: { fontSize: 12, textAlign: "center" },
  strong: { fontWeight: "800" },
});
