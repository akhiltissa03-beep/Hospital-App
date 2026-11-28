import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useI18n } from "../I18nProvider";
import { Ionicons } from "../icons";
import { useTheme } from "../theme";
import LanguagePicker from "./LanguagePicker";

/**
 * First-launch popup: pick a language and choose whether to sort hospitals by distance.
 * The text changes instantly when a different language is picked.
 */
export default function LocationPrompt({
  onAllow,
  onSkip,
}: {
  onAllow: () => void;
  onSkip: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useI18n();
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={onSkip}>
      <View style={s.scrim}>
        {/* Tap outside the card to close and explore */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onSkip} accessibilityLabel={tr("notNow")} />
        <View style={[s.card, { backgroundColor: t.card, borderColor: t.border }]}>
          <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={s.top}>
              <View style={{ flex: 1 }}>
                <LanguagePicker />
              </View>
              <Pressable onPress={onSkip} hitSlop={10} accessibilityLabel={tr("notNow")} style={s.close}>
                <Ionicons name="close" size={24} color={t.muted} />
              </Pressable>
            </View>

            <View style={s.icon}>
              <Ionicons name="location" size={32} color="#0d9488" />
            </View>
            <Text style={[s.title, { color: t.text }]}>{tr("popupTitle")}</Text>
            <Text style={[s.body, { color: t.muted }]}>{tr("popupBody")}</Text>

            <Pressable onPress={onAllow} style={[s.btn, s.primary]}>
              <Text style={[s.btnText, { color: "#fff" }]}>{tr("useCurrentLocation")}</Text>
            </Pressable>
            <Pressable onPress={onSkip} style={s.btn}>
              <Text style={[s.btnText, { color: t.muted }]}>{tr("notNow")}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "#000000aa", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 380, maxHeight: "92%", borderRadius: 24, borderWidth: 1, padding: 20 },
  content: { alignItems: "center" },
  top: { width: "100%", flexDirection: "row", alignItems: "flex-start", gap: 8 },
  close: { width: 44, height: 46, alignItems: "center", justifyContent: "center" },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#0d948822",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
    marginBottom: 14,
  },
  title: { fontSize: 20, fontWeight: "800", textAlign: "center" },
  body: { fontSize: 14, lineHeight: 20, textAlign: "center", marginTop: 8, marginBottom: 18 },
  btn: { width: "100%", borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 6 },
  primary: { backgroundColor: "#0d9488" },
  btnText: { fontSize: 15, fontWeight: "800" },
});
