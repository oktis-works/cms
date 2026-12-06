import { createSignal, onMount } from 'solid-js';
import { useI18n } from '../i18n';
import { runtimeApiUrl, runtimeWebUrl } from '../lib/runtime-config';
import { adminHref } from '../lib/admin-base';

interface Props {
  title?: string;
  description?: string;
  children: any;
}

export function BaseLayout({ title = 'OkCMS Admin', description = 'OkCMS Admin Dashboard', children }: Props) {
  const { locale, isRTL, t } = useI18n();
  const [docTitle, setDocTitle] = createSignal(title);

  // Update document title when it changes
  onMount(() => {
    const handleTitleChange = () => {
      const pageTitle = document.title.replace(' | OkCMS', '');
      setDocTitle(pageTitle);
    };
    handleTitleChange();
    const observer = new MutationObserver(handleTitleChange);
    observer.observe(document.querySelector('title')!, { childList: true });
    return () => observer.disconnect();
  });

  const apiUrl = runtimeApiUrl();
  const webUrl = runtimeWebUrl();
  const faviconHref = adminHref('/favicon.svg');

  return (
    <>
      <title>{docTitle()} | OkCMS</title>
      <meta name="description" content={description} />
      <meta name="okcms-api-url" content={apiUrl} />
      <meta name="okcms-web-url" content={webUrl} />
      <link rel="icon" type="image/svg+xml" href={faviconHref} />
      <html lang={locale} dir={isRTL ? 'rtl' : 'ltr'}>
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body>
          {children}
        </body>
      </html>
    </>
  ) as any;
}