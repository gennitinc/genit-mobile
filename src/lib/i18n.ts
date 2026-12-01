import { reloadAppAsync } from 'expo';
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
  { code: 'en', label: 'English', english: 'English', flag: '🇺🇸' },
  { code: 'es', label: 'Español', english: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', label: 'Français', english: 'French', flag: '🇫🇷' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

const DICTIONARIES: Record<Language, Record<string, string>> = { en: {}, es, fr };
const KEY = 'genit.language';

export const isLanguage = (value: unknown): value is Language => LANGUAGES.some((item) => item.code === value);

let language: Language = 'en';
const listeners = new Set<() => void>();

function apply(next: Language) {
  if (next === language) return;
  language = next;
  listeners.forEach((listener) => listener());
}

// The last language used on this device, so the app starts in it before the
// account has loaded.
SecureStore.getItemAsync(KEY)
  .then((saved) => {
    if (isLanguage(saved)) apply(saved);
  })
  .catch(() => undefined);

/**
 * The account's language wins: it is shared with the web app, so a change made
 * there shows here on the next launch, and the other way round.
 */
export function adoptAccountLanguage(value: unknown) {
  if (!isLanguage(value)) return;
  apply(value);
  SecureStore.setItemAsync(KEY, value).catch(() => undefined);
}

/**
 * Saves the language to the account, then reloads the whole app so every
 * screen, cached label and date starts over in it. Rejects, changing nothing,
 * when the account can't be updated (offline), so the two apps never disagree.
 */
export async function setLanguage(next: Language) {
  if (next === language || switchingTo) return;
  setSwitching(next);
  try {
    await api('user/preferences', { method: 'PUT', body: { language: next }, timeoutMs: 15_000 });
  } catch (error) {
    setSwitching(null);
    throw error;
  }
  await SecureStore.setItemAsync(KEY, next).catch(() => undefined);
  apply(next);
  // The overlay stays up until the reload replaces the whole app.
  await reloadAppAsync('Language changed');
}

// The language being switched to, while it saves and the app reloads.
let switchingTo: Language | null = null;
const switchingListeners = new Set<() => void>();

function setSwitching(next: Language | null) {
  switchingTo = next;
  switchingListeners.forEach((listener) => listener());
}

/** The language a switch is in progress to, or null; drives the full-screen overlay. */
export function useLanguageSwitch() {
  return useSyncExternalStore(
    (listener) => {
      switchingListeners.add(listener);
      return () => switchingListeners.delete(listener);
    },
    () => switchingTo
  );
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

/**
 * For a word that translates differently by meaning: "Open" as a conversation
 * status is "Abiertas", as a button "Abrir". The dictionary key is
 * "Open (conversation status)"; without one, it falls back to t(text).
 */
export function tc(text: string, context: string, ...values: (string | number | null | undefined)[]): string {
  const key = `${text} (${context})`;
  const translated = t(key, ...values);
  return translated === key || language === 'en' ? t(text, ...values) : translated;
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
