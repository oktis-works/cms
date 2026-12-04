import Home from '../home';
import Index from '../index';
import Single from '../single';
import Page from '../page';
import Archive from '../archive';
import NotFound from '../404';
import { renderToString } from 'solid-js/web';
import type { Component } from 'solid-js';
import type { ThemePageData, ThemeRenderContext, ThemeRenderOutput, ThemeSdkBridge } from '@oktis-works/cms/sdk/theme';

const templates: Record<string, Component<ThemePageData>> = {
  'home': Home,
  'index': Index,
  'single': Single,
  'page': Page,
  'archive': Archive,
  '404': NotFound,
};

export const templateKeys = Object.keys(templates);

export function render(
  key: string,
  data: ThemePageData,
  _ctx: ThemeRenderContext,
  _sdk: ThemeSdkBridge
): ThemeRenderOutput {
  const Component = templates[key] ?? templates['404']!;
  return { html: renderToString(() => <Component {...data} />) };
}
