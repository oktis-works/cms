import { For } from 'solid-js';
import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

function itemUrl(item: Record<string, unknown>): string {
  return typeof item.url === 'string' && item.url ? item.url : `/${String(item.slug ?? '')}`;
}

function itemDate(item: Record<string, unknown>): string | undefined {
  const value = item.publishedAt ?? item.published_at;
  return typeof value === 'string' || value instanceof Date ? String(value) : undefined;
}

function formatDate(value: string, timezone?: string, language?: string): string {
  return new Intl.DateTimeFormat(language || 'en', { dateStyle: 'medium', timeZone: timezone || 'UTC' }).format(new Date(value));
}

export default function Archive(props: ThemePageData) {
  const page = props.page;
  const site = props.site;
  const items = props.items as Record<string, unknown>[];
  return (
    <main class="site archive">
      <header class="archive-header">
        <div class="container">
          <h1 class="archive-title">{page.title}</h1>
          {page.excerpt && <p class="archive-description">{page.excerpt}</p>}
        </div>
      </header>
      <div class="container">
        <section class="posts">
          <div class="posts-grid">
            <For each={items}>
              {(item) => (
                <article class="post-card">
                  <div class="post-card__content">
                    <div class="post-card__header">
                      <time class="post-card__date">{itemDate(item) ? formatDate(itemDate(item)!, site.timezone, site.language) : ''}</time>
                    </div>
                    <h2 class="post-card__title">
                      <a href={itemUrl(item)}>{String(item.title ?? '')}</a>
                    </h2>
                    {item.excerpt ? <p class="post-card__excerpt">{String(item.excerpt)}</p> : null}
                    <a href={itemUrl(item)} class="btn btn-outline">Read More</a>
                  </div>
                </article>
              )}
            </For>
          </div>
        </section>
      </div>
    </main>
  );
}
