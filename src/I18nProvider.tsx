import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import en from "./i18n/en";
import { interpolate, isLang, loadMessages, type Lang, type MessageKey, type Messages } from "./i18n";

const LANG_KEY = "ll_language";

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [msgs, setMsgs] = useState<Messages>(en);
  const [ready, setReady] = useState(false);

  // Restore the language chosen on a previous launch.
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const saved = await AsyncStorage.getItem(LANG_KEY);
        if (isLang(saved) && saved !== "en") {
          setMsgs(await loadMessages(saved));
          setLangState(saved);
        }
      } catch {
        // fall back to English
      }
      setReady(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const setLang = useCallback(async (l: Lang) => {
    try {
      setMsgs(await loadMessages(l));
      setLangState(l);
      await AsyncStorage.setItem(LANG_KEY, l);
    } catch {
      // keep the current language if loading fails
    }
  }, []);

  const value = useMemo<I18n>(
    () => ({ lang, setLang, t: (key, vars) => interpolate(msgs[key] ?? en[key], vars) }),
    [lang, msgs, setLang],
  );

  if (!ready) return null; // avoids a flash of English before the saved language loads
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}
