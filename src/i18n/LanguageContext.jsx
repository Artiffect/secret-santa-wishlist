import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import es from './es.json';
import ko from './ko.json';

export const LANGUAGES = ['en', 'es', 'ko'];
const MESSAGES = { en, es, ko };
const DEFAULT_LANG = 'en';
const STORAGE_KEY = 'secret-santa-lang'; // index.html의 인라인 스크립트와 같은 키

function readStoredLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(saved) ? saved : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

function lookup(source, path) {
  return path.split('.').reduce((node, key) => node?.[key], source);
}

const I18nContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang);

  const setLang = useCallback((next) => {
    if (!LANGUAGES.includes(next)) return;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 사생활 보호 모드 등에서 저장이 막혀도 화면 전환은 그대로 동작
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = MESSAGES[lang].copyText.title;
  }, [lang]);

  // 'items.pajamas.name' 같은 경로로 찾고, 없으면 영어 → 경로 문자열 순으로 대체한다.
  // 문자열이면 {n} 같은 자리표시자를 vars 값으로 바꾼다.
  const t = useCallback(
    (path, vars) => {
      let value = lookup(MESSAGES[lang], path) ?? lookup(MESSAGES[DEFAULT_LANG], path) ?? path;
      if (typeof value === 'string' && vars) {
        value = value.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
      }
      return value;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>');
  return ctx;
}
