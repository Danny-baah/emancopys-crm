"use client";

import React, { createContext, useContext, useEffect, useState, useTransition } from "react";
import { Language, translations, Translations } from "./translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  isGerman: boolean;
  isEnglish: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "de",
  setLanguage: () => {},
  t: translations.de,
  isGerman: true,
  isEnglish: false,
});

const COOKIE_NAME = "emancopys_lang";
const STORAGE_KEY = "emancopys_lang";

export function LanguageProvider({
  children,
  initialLanguage = "de",
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  const [, startTransition] = useTransition();

  // On client mount, check localStorage/cookie
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (stored === "de" || stored === "en") {
        setLanguageState(stored);
        document.documentElement.lang = stored;
        return;
      }

      // Read cookie
      const match = document.cookie.match(new RegExp(`(^| )${COOKIE_NAME}=([^;]+)`));
      if (match && (match[2] === "de" || match[2] === "en")) {
        const langCookie = match[2] as Language;
        setLanguageState(langCookie);
        localStorage.setItem(STORAGE_KEY, langCookie);
        document.documentElement.lang = langCookie;
        return;
      }

      // Default to German
      setLanguageState("de");
      localStorage.setItem(STORAGE_KEY, "de");
      document.cookie = `${COOKIE_NAME}=de; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = "de";
    } catch {
      // Ignore if localStorage unavailable
    }
  }, []);

  function setLanguage(newLang: Language) {
    startTransition(() => {
      setLanguageState(newLang);
    });

    try {
      localStorage.setItem(STORAGE_KEY, newLang);
      document.cookie = `${COOKIE_NAME}=${newLang}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = newLang;
    } catch {
      // Ignore
    }
  }

  const value: LanguageContextType = {
    language,
    setLanguage,
    t: translations[language] || translations.de,
    isGerman: language === "de",
    isEnglish: language === "en",
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
