"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getCommunityDict, LOCALE_COOKIE, type AppLocale, type CommunityDict } from "@/lib/community-i18n";

interface LanguageContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  toggleLocale: () => void;
  t: CommunityDict;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  setLocale: () => {},
  toggleLocale: () => {},
  t: getCommunityDict("en"),
});

function readCookieLocale(): AppLocale | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=(en|id)(?:;|$)`));
  return match ? (match[1] as AppLocale) : null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<AppLocale>("en");

  useEffect(() => {
    const saved = readCookieLocale();
    if (saved && saved !== locale) {
      setLocaleState(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setLocale(next: AppLocale) {
    setLocaleState(next);
    if (typeof document !== "undefined") {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    }
    router.refresh();
  }

  function toggleLocale() {
    setLocale(locale === "en" ? "id" : "en");
  }

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: getCommunityDict(locale),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
