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
  const { locale, isRTL } = useI18n();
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

  // Atualiza o documento existente (index.html já tem <html><head><body>).
  // Meta tags são injetadas no INÍCIO do <head> (antes do stylesheet) para
  // não ficarem órfãs no final. Valores nunca ficam vazios: usamos defaults
  // quando a variável de ambiente ou o meta tag não estiver definido.
  onMount(() => {
    const apiUrl = runtimeApiUrl();
    const webUrl = runtimeWebUrl();
    const faviconHref = adminHref('/favicon.svg');

    // Seta atributos do <html> existente
    document.documentElement.lang = locale;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';

    // Injeta metadados no <head> existente, no início (antes do stylesheet)
    const setMeta = (name: string, content: string) => {
      if (!content) return; // nunca injeta valor vazio
      let el = document.querySelector<HTMLElement>(`meta[name="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('name', name);
        document.head.insertBefore(el, document.head.firstChild);
      }
      el.setAttribute('content', content);
    };

    setMeta('description', description);
    setMeta('okcms-api-url', apiUrl);
    setMeta('okcms-web-url', webUrl);

    // Ícone (apenas se ainda não existir)
    let link = document.querySelector<HTMLElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'icon');
      link.setAttribute('type', 'image/svg+xml');
      document.head.insertBefore(link, document.head.firstChild);
    }
    link.setAttribute('href', faviconHref);

    // Título inicial
    document.title = `${title} | OkCMS`;
  });

  return (
    <>
      {children}
    </>
  ) as any;
}