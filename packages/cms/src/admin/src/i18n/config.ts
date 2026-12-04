export type Locale = 
  | 'pt-BR' | 'en' | 'es-ES' 
  | 'ru' | 'uk' | 'tr' | 'he' | 'it' | 'pl' | 'zh-CN' | 'ja' 
  | 'ar' | 'sw' | 'yo' | 'zu' | 'am' | 'ha' | 'ig';

/** Every locale the Admin is prepared to ship. A locale only reaches the UI
 * when its JSON file exists — see SUPPORTED_LOCALES below. */
export const ALL_SUPPORTED_LOCALES: Locale[] = [
  'pt-BR', 'en', 'es-ES', 
  'ru', 'uk', 'tr', 'he', 'it', 'pl', 'zh-CN', 'ja', 
  'ar', 'sw', 'yo', 'zu', 'am', 'ha', 'ig'
];
export const DEFAULT_LOCALE: Locale = 'en';
export const FALLBACK_LOCALE: Locale = 'en';

// RTL (Right-to-Left) locales
export const RTL_LOCALES: Locale[] = ['he', 'ar'];

export const LOCALE_LABELS: Record<Locale, string> = {
  'pt-BR': 'Português (Brasil)',
  'en': 'English',
  'es-ES': 'Español',
  'ru': 'Русский',
  'uk': 'Українська',
  'tr': 'Türkçe',
  'he': 'עברית',
  'it': 'Italiano',
  'pl': 'Polski',
  'zh-CN': '中文 (简体)',
  'ja': '日本語',
  'ar': 'العربية',
  'sw': 'Kiswahili',
  'yo': 'Yorùbá',
  'zu': 'isiZulu',
  'am': 'አማርኛ',
  'ha': 'Hausa',
  'ig': 'Igbo'
};

export const LOCALE_FLAGS: Record<Locale, string> = {
  'pt-BR': '🇧🇷',
  'en': '🇺🇸',
  'es-ES': '🇪🇸',
  'ru': '🇷🇺',
  'uk': '🇺🇦',
  'tr': '🇹🇷',
  'he': '🇮🇱',
  'it': '🇮🇹',
  'pl': '🇵🇱',
  'zh-CN': '🇨🇳',
  'ja': '🇯🇵',
  'ar': '🇸🇦',
  'sw': '🇹🇿',
  'yo': '🇳🇬',
  'zu': '🇿🇦',
  'am': '🇪🇹',
  'ha': '🇳🇬',
  'ig': '🇳🇬'
};

export function isValidLocale(locale: string): locale is Locale {
  return SUPPORTED_LOCALES.includes(locale as Locale);
}

export function isRTLLocale(locale: Locale): boolean {
  return RTL_LOCALES.includes(locale);
}

/**
 * Locales that actually ship a translation file.
 *
 * `import.meta.glob` is expanded at build time, so the language selector can
 * never offer a locale whose JSON is missing (those used to fall back to
 * English silently). Adding `locales/<code>.json` enables the locale.
 */
const LOCALE_MODULES = import.meta.glob('./locales/*.json');

export const AVAILABLE_LOCALES: Locale[] = ALL_SUPPORTED_LOCALES.filter((locale) =>
  Object.keys(LOCALE_MODULES).includes(`./locales/${locale}.json`),
);

/** Locales offered in the UI. `en` is the guaranteed fallback of the loader. */
export const SUPPORTED_LOCALES: Locale[] = AVAILABLE_LOCALES.length > 0 ? AVAILABLE_LOCALES : ['en'];