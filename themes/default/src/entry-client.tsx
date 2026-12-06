import { hydrate } from 'solid-js/web';
import { readThemeHydrationPayload } from '@oktis-works/cms/sdk/theme';
import Home from '../home';
import Index from '../index';
import Single from '../single';
import Page from '../page';
import Archive from '../archive';
import NotFound from '../404';
import type { Component } from 'solid-js';
import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

const templates: Record<string, Component<ThemePageData>> = {
  home: Home,
  index: Index,
  single: Single,
  page: Page,
  archive: Archive,
  404: NotFound,
};

const payload = readThemeHydrationPayload();
if (!payload) {
  throw new Error('Theme hydration payload not found');
}

// Garante que o estado de hidratação global (_$HY) existe antes de hidratar.
// O runtime do Solid acessa `globalThis._$HY.done` ao iniciar a hidratação; se
// não estiver definido (o script de hydration é apenas JSON estático, não
// executável), lança `Cannot read properties of undefined (reading 'done')` e
// trava a página. Um fallback mínimo com `done: false` faz o runtime seguir o
// fluxo normal de hidratação em vez de abortar.
if (!(globalThis as { _$HY?: { done?: boolean } })._$HY) {
  (globalThis as { _$HY: { done: boolean } })._$HY = { done: false };
}

const { templateKey, data } = payload;
const Component = templates[templateKey] ?? templates['404']!;

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element not found');
}

hydrate(() => <Component {...data} />, root);
