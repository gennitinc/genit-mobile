import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

import es from '@/locales/es.json';
import fr from '@/locales/fr.json';

import { api } from './api';

/**
 * The interface language: menus, buttons and labels. Chat with Genit is not
 * tied to it; the assistant answers in English unless asked for another language.
 *
 * Strings are keyed by their English text: `t('Sign out')`. Placeholders are
 * written `{0}`, `{1}`… and filled from the extra arguments, so a translation
 * can move them: `t('{0} plan · {1} credits', plan, credits)`.
 * `npm run i18n` lists strings that still need a translation.
 */
export const LANGUAGES = [
  { code: 'en', label: 'English', english: 'English' },
  { code: 'es', label: 'Español', english: 'Spanish' },
  { code: 'fr', label: 'Français', english: 'French' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

const DICTIONARIES: Record<Language, Record<string, string>> = { en: {}, es, fr };
const KEY = 'genit.language';

export const isLanguage = (value: unknown): value is Language => LANGUAGES.some((item) => item.code === value);

let language: Language = 'en';
// Set once a choice is restored or made on this device; until then the
// account's saved preference (shared with the web app) applies.
let chosenHere = false;
const listeners = new Set<() => void>();

function apply(next: Language) {
  if (next === language) return;
  language = next;
  listeners.forEach((listener) => listener());
}

SecureStore.getItemAsync(KEY)
  .then((saved) => {
    if (isLanguage(saved)) {
      chosenHere = true;
      apply(saved);
    }
  })
  .catch(() => undefined);

/** Called with the signed-in account, so a language picked on the web carries over. */
export function adoptAccountLanguage(value: unknown) {
  if (!chosenHere && isLanguage(value)) apply(value);
}

export function setLanguage(next: Language) {
  chosenHere = true;
  apply(next);
  SecureStore.setItemAsync(KEY, next).catch(() => undefined);
  // Best effort: the account keeps the choice for the web app and other devices.
  api('user/preferences', { method: 'PUT', body: { language: next } }).catch(() => undefined);
}

export function getLanguage() {
  return language;
}

/** BCP 47 tag for dates and numbers. */
export function locale() {
  return language;
}

/** Translates English UI copy into the current language; unknown text comes back as it is. */
export function t(text: string, ...values: (string | number | null | undefined)[]): string {
  const template = (language === 'en' ? undefined : DICTIONARIES[language][text]) ?? text;
  if (!values.length) return template;
  return template.replace(/\{(\d+)\}/g, (match, index: string) => {
    const value = values[Number(index)];
    return value === undefined || value === null ? '' : String(value);
  });
}

/** Translates a value that may be copy (a label from a data list) and leaves anything else alone. */
export function tx<T>(value: T): T {
  return (typeof value === 'string' ? t(value) : value) as T;
}

/** Re-renders the calling component when the language changes. Returns the current language. */
export function useLanguage() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => language
  );
}
