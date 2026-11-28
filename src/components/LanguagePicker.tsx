import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useI18n } from "../I18nProvider";
import { Ionicons } from "../icons";
import { LANGUAGES } from "../i18n";
import { useTheme } from "../theme";

/** Drop-down list of the 20 languages, each shown in its own script. */
export default function LanguagePicker() {
  const t = useTheme();
  const { lang, setLang, t: tr } = useI18n();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang);

  return (
    <View style={{ width: "100%" }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityLabel={tr("language")}
        style={[s.field, { backgroundColor: t.cardAlt, borderColor: t.border }]}
      >
        <Ionicons name="globe-outline" size={18} color={t.brandText} />
        <Text style={[s.value, { color: t.text }]}>{current?.name}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={t.muted} />
      </Pressable>

      {open && (
        <View style={[s.list, { backgroundColor: t.card, borderColor: t.border }]}>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 210 }} showsVerticalScrollIndicator>
            {LANGUAGES.map((l) => {
              const active = l.code === lang;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => {
                    setLang(l.code);
                    setOpen(false);
                  }}
                  style={[s.row, active && { backgroundColor: t.brandSoft }]}
                >
                  <Text style={[s.rowText, { color: active ? t.brandText : t.text, fontWeight: active ? "800" : "500" }]}>
                    {l.name}
                  </Text>
                  {active && <Ionicons name="checkmark" size={18} color={t.brandText} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 13 },
  value: { flex: 1, fontSize: 15, fontWeight: "700" },
  list: { marginTop: 6, borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12 },
  rowText: { fontSize: 15 },
});
