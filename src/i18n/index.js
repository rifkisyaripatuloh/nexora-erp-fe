import { useCallback } from 'react';
import id from './id';
import en from './en';
import { useUiStore } from '@/stores/uiStore';

const DICTIONARIES = { id, en };

function resolvePath(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function translate(language, key, params = {}) {
  const dict = DICTIONARIES[language] || DICTIONARIES.id;
  let template = resolvePath(dict, key);
  if (template === undefined) {
    template = resolvePath(DICTIONARIES.id, key) ?? resolvePath(DICTIONARIES.en, key) ?? key;
  }
  if (typeof template !== 'string') return key;

  return template.replace(/\{\{(\w+)\}\}/g, (_, token) =>
    params[token] !== undefined ? String(params[token]) : `{{${token}}}`
  );
}

export function useTranslation() {
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);
  const toggleLanguage = useUiStore((state) => state.toggleLanguage);

  const t = useCallback(
    (key, params) => translate(language, key, params),
    [language]
  );

  return { t, language, setLanguage, toggleLanguage };
}
