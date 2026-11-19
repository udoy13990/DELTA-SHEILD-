import React, { createContext, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import type { DistrictRecord, Language } from '../types';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
  districtName: (d: Pick<DistrictRecord, 'nameEn' | 'nameBn'>) => string;
  divisionName: (d: Pick<DistrictRecord, 'divisionEn' | 'divisionBn'>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('deltashield_lang');
      if (saved === 'bn' || saved === 'en') return saved;
    }
    return 'bn';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('deltashield_lang', language);
      document.documentElement.lang = language === 'bn' ? 'bn' : 'en';
    }
  }, [language]);

  const setLanguage = (lang: Language) => setLanguageState(lang);
  const toggleLanguage = () => setLanguageState((prev) => (prev === 'en' ? 'bn' : 'en'));

  const t = (key: string) => TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key;

  const districtName = (d: Pick<DistrictRecord, 'nameEn' | 'nameBn'>) =>
    language === 'bn' ? d.nameBn : d.nameEn;

  const divisionName = (d: Pick<DistrictRecord, 'divisionEn' | 'divisionBn'>) =>
    language === 'bn' ? d.divisionBn : d.divisionEn;

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, toggleLanguage, t, districtName, divisionName }}
    >
      <div className={language === 'bn' ? 'font-[var(--font-bn)]' : ''}>{children}</div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
