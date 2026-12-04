import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

export default function Index(props: ThemePageData) {
  const page = props.page;
  const content = props.content;
  return (
    <main class="site page">
      <header class="page-header">
        <div class="container">
          <h1>{page.title}</h1>
          {page.excerpt && <p class="page-excerpt">{page.excerpt}</p>}
        </div>
      </header>
      <div class="page-content">
        <div class="container">
          <div class="entry-content" innerHTML={String(content.html ?? '')} />
        </div>
      </div>
    </main>
  );
}
