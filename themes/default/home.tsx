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

export default function Home(props: ThemePageData) {
  const site = props.site;
  const items = props.items as Record<string, unknown>[];
  return (
    <main class="site">
      <header class="site-header">
        <div class="container">
          <h1>{site.title}</h1>
          <p>{site.description}</p>
        </div>
      </header>
      <section class="hero">
        <div class="hero-content">
          <h1>Welcome to {site.title}</h1>
          <p class="hero-subtitle">{site.description || 'A modern CMS built with Solid and TypeScript.'}</p>
          <a href="/blog" class="btn btn-primary">Read the Blog</a>
        </div>
      </section>
      <section class="about-preview">
        <div class="container">
          <div class="about-content">
            <h2>About This Site</h2>
            <p>This is the default OkCMS theme, built with Solid SSR.</p>
            <a href="/about" class="btn btn-secondary">Learn More</a>
          </div>
        </div>
      </section>
      <section class="posts">
        <div class="container">
          <header class="section-header">
            <h2>Latest Posts</h2>
          </header>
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
        </div>
      </section>
    </main>
  );
}
