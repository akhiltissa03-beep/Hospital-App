import { registerRootComponent } from "expo";
import { createElement as h, useEffect, useState, type ComponentType } from "react";
import { ScrollView, Text, View } from "react-native";

/**
 * Startup safety net.
 *
 * Expo Go shows a blank "Something went wrong" screen when the app fails while loading.
 * This wrapper loads the real app inside a try/catch and, if anything throws (at import time
 * or later as an uncaught error), shows the real error text on screen so it can be fixed.
 */

type Listener = (e: Error) => void;
let listener: Listener | null = null;
let pending: Error | null = null;

const report = (e: Error) => {
  if (listener) listener(e);
  else pending = e;
};

// Uncaught JS errors (including async ones) land here instead of closing the app.
const errorUtils = (globalThis as { ErrorUtils?: { setGlobalHandler: (fn: (e: Error) => void) => void } }).ErrorUtils;
errorUtils?.setGlobalHandler((e) => report(e));

let loaded: ComponentType | null = null;
let loadError: Error | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loaded = require("./App").default as ComponentType;
} catch (e) {
  loadError = e instanceof Error ? e : new Error(String(e));
}

function ErrorScreen({ error }: { error: Error }) {
  return h(
    View,
    { style: { flex: 1, backgroundColor: "#7f1d1d", padding: 24, paddingTop: 64 } },
    h(Text, { style: { color: "#fff", fontSize: 20, fontWeight: "800" } }, "LifeLine could not start"),
    h(
      ScrollView,
      { style: { marginTop: 16 } },
      h(Text, { selectable: true, style: { color: "#fecaca", fontSize: 13 } }, `${error.message}\n\n${error.stack ?? ""}`),
    ),
  );
}

function Root() {
  const [error, setError] = useState<Error | null>(loadError ?? pending);

  useEffect(() => {
    listener = setError;
    const id = setTimeout(() => pending && setError(pending), 0);
    return () => {
      clearTimeout(id);
      listener = null;
    };
  }, []);

  if (error) return h(ErrorScreen, { error });
  if (!loaded) return null;
  return h(loaded);
}

registerRootComponent(Root);
