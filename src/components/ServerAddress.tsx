import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { defaultApiUrl, getApiUrl, normalizeApiUrl, saveApiUrl } from "../config";
import { useTheme } from "../theme";

/**
 * Where the app finds the LifeLine server. The installed app cannot guess it, and a home computer's
 * address can change, so it can be typed here without building the app again.
 */
export default function ServerAddress({ onChanged }: { onChanged: () => void }) {
  const t = useTheme();
  const [value, setValue] = useState(getApiUrl());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  /** Asks the server for one hospital to see whether it answers. */
  const probe = async (url: string): Promise<string | null> => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(`${url}/api/availability?limit=1`, { signal: ctrl.signal });
      if (!res.ok) return `The server answered with an error (${res.status}).`;
      const json = await res.json();
      return Array.isArray(json?.facilities) ? null : "That address answered, but it is not a LifeLine server.";
    } catch (e) {
      return e instanceof Error && e.name === "AbortError" ? "No answer after 8 seconds." : "Could not connect.";
    } finally {
      clearTimeout(timer);
    }
  };

  const test = async () => {
    const n = normalizeApiUrl(value) ?? (value.trim() ? null : defaultApiUrl());
    if (!n) return setMsg({ ok: false, text: "That is not a valid address. Example: https://your-server" });
    setBusy(true);
    setMsg(null);
    const err = await probe(n);
    setBusy(false);
    setMsg(err ? { ok: false, text: `${err} Check the address, that the website is running, and that the phone is on the same Wi-Fi.` } : { ok: true, text: "Connected. The server is reachable." });
  };

  const save = async () => {
    const n = await saveApiUrl(value);
    if (!n) return setMsg({ ok: false, text: "That is not a valid address. Example: https://your-server" });
    setValue(n);
    setMsg({ ok: true, text: "Saved. Loading the hospitals again…" });
    onChanged();
  };

  const reset = async () => {
    const n = await saveApiUrl("");
    setValue(n ?? defaultApiUrl());
    setMsg({ ok: true, text: "Back to the address that came with the app." });
    onChanged();
  };

  return (
    <View style={{ padding: 14, gap: 10 }}>
      <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>
        Address of the LifeLine server (backend), for example https://your-server, or the address of your computer on the same Wi-Fi.
      </Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        selectTextOnFocus
        placeholder="https://your-server"
        placeholderTextColor={t.muted}
        style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.cardAlt }]}
        accessibilityLabel="Server address"
      />
      <View style={s.row}>
        <Pressable onPress={test} disabled={busy} style={[s.btn, { borderColor: t.border }]}>
          {busy ? <ActivityIndicator color={t.brand} /> : <Text style={[s.btnText, { color: t.text }]}>Test</Text>}
        </Pressable>
        <Pressable onPress={save} style={[s.btn, { backgroundColor: t.brand, borderColor: t.brand }]}>
          <Text style={[s.btnText, { color: "#fff" }]}>Save</Text>
        </Pressable>
        <Pressable onPress={reset} style={[s.btn, { borderColor: t.border }]}>
          <Text style={[s.btnText, { color: t.muted }]}>Reset</Text>
        </Pressable>
      </View>
      {msg ? <Text style={{ color: msg.ok ? "#10b981" : t.danger, fontSize: 12, fontWeight: "600", lineHeight: 17 }}>{msg.text}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  row: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, minHeight: 42, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  btnText: { fontSize: 14, fontWeight: "700" },
});
