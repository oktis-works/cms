import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

function relatedUrl(item: Record<string, unknown>): string {
  return typeof item.url === 'string' && item.url ? item.url : `/${String(item.slug ?? '')}`;
}

function formatDate(value: string, timezone?: string, language?: string): string {
  return new Intl.DateTimeFormat(language || 'en', { dateStyle: 'medium', timeZone: timezone || 'UTC' }).format(new Date(value));
}

export default function Single(props: ThemePageData) {
  const page = props.page;
  const site = props.site;
  const content = props.content;
  return (
    <article class="site single post-single">
      <div class="container">
        <header class="post-header">
          <h1 class="post-title">{page.title}</h1>
          <div class="post-meta">
            <time class="post-date">{page.publishedAt ? formatDate(page.publishedAt, site.timezone, site.language) : ''}</time>
          </div>
        </header>
        <div class="post-body" innerHTML={String(content.html ?? '')} />
        <footer class="post-footer">
          <nav class="post-nav" aria-label="Post navigation">
            {page.previous && (
              <a href={relatedUrl(page.previous as unknown as Record<string, unknown>)} class="post-nav__prev">
                <span class="post-nav__label">Previous</span>
                <span class="post-nav__title">{String(page.previous.title)}</span>
              </a>
            )}
            {page.next && (
              <a href={relatedUrl(page.next as unknown as Record<string, unknown>)} class="post-nav__next">
                <span class="post-nav__label">Next</span>
                <span class="post-nav__title">{String(page.next.title)}</span>
              </a>
            )}
          </nav>
        </footer>
      </div>
    </article>
  );
}
