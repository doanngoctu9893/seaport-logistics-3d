import { useCallback, useSyncExternalStore } from "react";
import { MESSAGES } from "./translations";
import type { Locale, TranslationKey } from "./translations";

export type { Locale, TranslationKey };

const STORAGE_KEY = "portwise:locale";

export function parseLocale(raw: unknown): Locale | null {
  if (raw === "vi" || raw === "en") return raw;
  if (typeof raw === "string") {
    const low = raw.trim().toLowerCase();
    if (low === "vi" || low.startsWith("vi-")) return "vi";
    if (low === "en" || low.startsWith("en-")) return "en";
  }
  return null;
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match));
}

export function translate(locale: Locale, key: TranslationKey, params?: Record<string, string | number>): string {
  const raw = MESSAGES[locale][key] ?? MESSAGES.en[key] ?? key;
  return interpolate(raw, params);
}

export function formatNumber(value: number, locale: Locale, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", opts).format(value);
}

/** Human-readable compact duration ("38 giây" / "38 s", "12 phút" / "12 min", "1 giờ 40 phút" / "1 h 40 min"). */
export function formatDurationLoc(sec: number, locale: Locale): string {
  const s = Math.max(0, Math.round(sec));
  if (locale === "vi") {
    if (s < 60) return `${s} giây`;
    const m = Math.round(s / 60);
    if (m < 60) return `${m} phút`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h} giờ ${rem} phút` : `${h} giờ`;
  }
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h} h ${rem} min` : `${h} h`;
}

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "vi";
  try {
    const stored = parseLocale(window.localStorage.getItem(STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // ignore storage errors in restricted environments
  }
  return "vi";
}

function syncDocument(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.title = MESSAGES[locale]["app.title"];
}

let currentLocale: Locale = readStoredLocale();
syncDocument(currentLocale);

const listeners = new Set<() => void>();
const notify = (): void => listeners.forEach((l) => l());

export const i18n = {
  get: (): Locale => currentLocale,
  set(next: Locale): void {
    if (currentLocale === next) return;
    currentLocale = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    syncDocument(next);
    notify();
  },
  toggle(): void {
    i18n.set(currentLocale === "vi" ? "en" : "vi");
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useLocale(): Locale {
  return useSyncExternalStore(i18n.subscribe, i18n.get, () => "vi");
}

export function useT(): (key: TranslationKey, params?: Record<string, string | number>) => string {
  const locale = useLocale();
  return useCallback((key: TranslationKey, params?: Record<string, string | number>) => translate(locale, key, params), [locale]);
}

/** Imperative translation helper (for toasts and non-React utilities). */
export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  return translate(currentLocale, key, params);
}
