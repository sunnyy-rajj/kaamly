import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, translate } from '../utils/i18n.js';

const STORAGE_KEY = 'kaamly_language';
const LanguageContext = createContext(null);

function readStoredLanguage() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return LANGUAGES.some((language) => language.code === stored) ? stored : 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(readStoredLanguage);

  const setLanguage = useCallback((code) => {
    if (!LANGUAGES.some((languageOption) => languageOption.code === code)) return;
    localStorage.setItem(STORAGE_KEY, code);
    setLanguageState(code);
  }, []);

  // Keep the document language accurate for screen readers.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback((key, fallback) => translate(language, key, fallback), [language]);

  const value = useMemo(
    () => ({ language, setLanguage, t, languages: LANGUAGES }),
    [language, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
