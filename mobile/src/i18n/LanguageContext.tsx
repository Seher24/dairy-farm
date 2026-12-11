import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Lang, StringKey, strings } from "./strings";

const STORAGE_KEY = "gawala.lang";

type Ctx = {
  lang: Lang;
  isUrdu: boolean;
  t: (key: StringKey) => string;
  toggleLang: () => void;
  setLang: (lang: Lang) => void;
};

const LanguageContext = createContext<Ctx | null>(null);

/**
 * Language swaps strings only. We intentionally do NOT flip I18nManager RTL
 * on toggle — that causes large layout shifts (CLS) in Expo Go.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      if (v === "en" || v === "ur") setLangState(v);
    });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    void AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "ur" : "en");
  }, [lang, setLang]);

  const t = useCallback((key: StringKey) => strings[lang][key], [lang]);

  const value = useMemo(
    () => ({ lang, isUrdu: lang === "ur", t, toggleLang, setLang }),
    [lang, t, toggleLang, setLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n must be used within LanguageProvider");
  return ctx;
}
