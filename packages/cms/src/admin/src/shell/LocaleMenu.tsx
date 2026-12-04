import { createSignal, onMount } from 'solid-js';
import { useSession } from '../lib/session';
import { apiClient } from '../lib/api';

const LOCALES = [
  { code: 'pt-BR', name: 'Português (Brasil)', dir: 'ltr' },
  { code: 'en', name: 'English', dir: 'ltr' },
  { code: 'es-ES', name: 'Español', dir: 'ltr' },
  { code: 'it', name: 'Italiano', dir: 'ltr' },
  { code: 'fr', name: 'Français', dir: 'ltr' },
  { code: 'de', name: 'Deutsch', dir: 'ltr' },
  { code: 'ja', name: '日本語', dir: 'ltr' },
  { code: 'zh-CN', name: '中文 (简体)', dir: 'ltr' },
  { code: 'ko', name: '한국어', dir: 'ltr' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'he', name: 'עברית', dir: 'rtl' },
  { code: 'ru', name: 'Русский', dir: 'ltr' },
  { code: 'tr', name: 'Türkçe', dir: 'ltr' },
  { code: 'pl', name: 'Polski', dir: 'ltr' },
];

export function LocaleMenu() {
  const { user } = useSession();
  const [open, setOpen] = createSignal(false);
  const [currentLocale, setCurrentLocale] = createSignal('pt-BR');

  onMount(async () => {
    try {
      const locale = await apiClient.getUserLocale();
      setCurrentLocale(locale);
    } catch {
      // Use default
    }
  });

  const handleLocaleChange = async (locale: string) => {
    setCurrentLocale(locale);
    setOpen(false);
    try {
      await apiClient.setUserLocale(locale);
      window.location.reload();
    } catch {
      // Ignore
    }
  };

  const currentCode = currentLocale();
  const currentLocaleObj = (LOCALES.find(l => l.code === currentCode) ?? LOCALES[0]) as typeof LOCALES[0];

  return (
    <div class="admin-bar__locale" role="menu" aria-label="Idioma">
      <button
        class="admin-bar__locale-btn"
        onClick={() => setOpen(!open())}
        aria-expanded={open()}
        aria-haspopup="true"
      >
        <span class="admin-bar__locale-flag">{getFlag(currentLocaleObj.code)}</span>
        <span class="admin-bar__locale-name">{currentLocaleObj.name}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open() && (
        <div class="admin-bar__locale-dropdown" role="menu">
          {LOCALES.map((locale) => (
            <button
              class={`admin-bar__locale-item ${locale.code === currentCode ? 'active' : ''}`}
              role="menuitem"
              onClick={() => handleLocaleChange(locale.code)}
            >
              <span class="admin-bar__locale-flag">{getFlag(locale.code)}</span>
              <span class="admin-bar__locale-name">{locale.name}</span>
              {locale.code === currentCode && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function getFlag(code: string): string {
  const flags: Record<string, string> = {
    'pt-BR': '🇧🇷',
    'en': '🇺🇸',
    'es-ES': '🇪🇸',
    'it': '🇮🇹',
    'fr': '🇫🇷',
    'de': '🇩🇪',
    'ja': '🇯🇵',
    'zh-CN': '🇨🇳',
    'ko': '🇰🇷',
    'ar': '🇸🇦',
    'he': '🇮🇱',
    'ru': '🇷🇺',
    'tr': '🇹🇷',
    'pl': '🇵🇱',
  };
  return flags[code] ?? '🌐';
}