import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, LanguageCode } from '../i18n/translations';

const LANGUAGE_STORAGE_KEY = '@sparedriver_language';

/**
 * Converts a raw camelCase, snake_case or SCREAMING_SNAKE key into a clean, human-readable sentence.
 * Guarantees that internal code identifiers (e.g. tripStartedTitle, notif_trip_start_req_title)
 * are NEVER displayed directly to users.
 */
function humanizeKey(key: string): string {
  if (!key || typeof key !== 'string') return '';
  
  // Clean prefixes like notif_
  let clean = key.replace(/^notif_/, '');
  
  // Remove suffixes like Title, Message, Prompt, Body, Desc, Btn
  clean = clean.replace(/(?:_body|_title|_prompt|_desc|_msg|_btn|Title|Message|Prompt|Body|Desc|Btn)$/i, '');
  
  // Split on underscores or camelCase boundaries
  const words = clean
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/);
    
  const humanized = words
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  return humanized || key;
}

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  t: (key: string, params?: Record<string, string | number>, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: async () => {},
  t: (key, _params, fallback) => fallback || humanizeKey(key),
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLangState] = useState<LanguageCode>('en');

  useEffect(() => {
    const loadStoredLanguage = async () => {
      try {
        const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (stored === 'en' || stored === 'mr' || stored === 'hi') {
          setLangState(stored);
        }
      } catch (e) {
        console.warn('Failed to load stored language preference:', e);
      }
    };
    loadStoredLanguage();
  }, []);

  const setLanguage = async (newLang: LanguageCode) => {
    setLangState(newLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
    } catch (e) {
      console.warn('Failed to persist language preference:', e);
    }
  };

  // Stable per language, so effects that show text do not run again on every render.
  const t = useCallback((
    key: string,
    params?: Record<string, string | number>,
    fallback?: string
  ): string => {
    const entry = translations[key];
    let text = entry
      ? (entry[language] || entry.en || entry.hi || entry.mr || fallback || humanizeKey(key))
      : (fallback || humanizeKey(key));

    if (params) {
      Object.keys(params).forEach((paramKey) => {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(params[paramKey]));
      });
    }

    return text;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
