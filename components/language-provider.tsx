"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import { Language, translations, Translations } from "@/lib/translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("signmate_language") as Language | null;
      if (saved === "kh" || saved === "en") {
        setLanguageState(saved);
        document.documentElement.lang = saved === "kh" ? "km" : "en";
      } else {
        // Check browser language
        const browserLang = navigator.language?.toLowerCase() || "";
        if (browserLang.startsWith("km") || browserLang.startsWith("kh")) {
          setLanguageState("kh");
          document.documentElement.lang = "km";
        } else {
          document.documentElement.lang = "en";
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("signmate_language", lang);
      document.documentElement.lang = lang === "kh" ? "km" : "en";
    } catch {
      // ignore
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "kh" : "en");
  };

  const t = useMemo(() => {
    return translations[language];
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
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

export function useOptionalLanguage() {
  return useContext(LanguageContext);
}
