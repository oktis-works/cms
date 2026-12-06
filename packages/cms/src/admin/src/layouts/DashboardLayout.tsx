import { createSignal, onMount, onCleanup, type JSX } from 'solid-js';
import { useLocation, A } from '@solidjs/router';
import { createIcons, icons } from 'lucide';
import { AdminBar } from '../components/admin-bar/AdminBar';
import { Footer } from '../components/Footer';
import { AtGlanceWidget } from '../components/dashboard-widgets/AtGlanceWidget';
import { QuickDraftWidget } from '../components/dashboard-widgets/QuickDraftWidget';
import { ActivityWidget } from '../components/dashboard-widgets/ActivityWidget';
import { PluginExtensionsSlot, PluginDashboardWidgetsSlot } from '../ext/extensions';
import { Sidebar } from '../shell/Sidebar';
import { RateLimitNotice } from '../shell/RateLimitNotice';
import { useI18n, getTFunction, type Locale } from '../i18n';
import { apiClient, RATE_LIMITED_EVENT } from '../lib/api';
import { adminHref } from '../lib/admin-base';
import '../styles/admin.css';

interface DashboardLayoutProps {
  children?: (() => JSX.Element) | JSX.Element | null;
}

export function DashboardLayout(props: DashboardLayoutProps) {
  const location = useLocation();
  const { t, locale, isRTL } = useI18n();
  const [sessionState, setSessionState] = createSignal<'anonymous' | 'authenticated' | 'unavailable'>('unavailable');
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(false);
  const [navGroupsOpen, setNavGroupsOpen] = createSignal<Record<string, boolean>>({
    settings: false,
    themes: false,
  });
  const [postTypes, setPostTypes] = createSignal<Array<{ slug: string; name: string; pluralLabel: string; menuIcon?: string }>>([]);
  const [taxonomies, setTaxonomies] = createSignal<Array<{ slug: string; name: string; labels?: Record<string, string>; attachTo?: string[] }>>([]);
  const [rateLimitNotice, setRateLimitNotice] = createSignal<{ visible: boolean; retryAfter: number | null }>({ visible: false, retryAfter: null });

  const pathname = location.pathname;

  const isActive = (href: string): boolean => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navActive = {
    dashboard: isActive('/'),
    media: isActive('/media'),
    users: isActive('/users'),
    menus: isActive('/menus'),
    settings: isActive('/settings'),
    plugins: isActive('/plugins'),
    themes: isActive('/themes'),
    customize: isActive('/customize'),
    comments: isActive('/comments'),
  };

  const settingsChildren = [
    { href: '/settings/reading', key: 'settings.reading.title', active: isActive('/settings/reading') },
    { href: '/settings/seo', key: 'settings.seo.title', active: isActive('/settings/seo') },
    { href: '/settings/post-types', key: 'settings.postTypes.title', active: isActive('/settings/post-types') },
    { href: '/settings/custom-fields', key: 'settings.customFields.title', active: isActive('/settings/custom-fields') },
    { href: '/settings/taxonomies', key: 'settings.taxonomies.title', active: isActive('/settings/taxonomies') },
    { href: '/settings/access', key: 'access.title', active: isActive('/settings/access') },
    { href: '/settings/logs', key: 'logs.title', active: isActive('/settings/logs') },
    { href: '/settings/webhooks', key: 'webhooks.title', active: isActive('/settings/webhooks') },
    { href: '/settings/api-keys', key: 'apiKeys.title', active: isActive('/settings/api-keys') },
  ];

  // Session guard
  onMount(async () => {
    const state = sessionState();
    if (state === 'authenticated') return;
    if (state === 'anonymous') {
      if (pathname.endsWith('/login')) return; // já está na tela de login
      window.location.replace(adminHref('/login'));
      return;
    }
    const session = await apiClient.checkSession();
    if (session === 'unauthenticated') {
      if (pathname.endsWith('/login')) return; // já está na tela de login
      window.location.replace(adminHref('/login'));
    } else {
      setSessionState(session);
    }
  });

  // Proactive refresh
  onMount(() => {
    apiClient.installProactiveRefresh();
    void apiClient.ensureFreshSession();
  });

  // Rate limit notice
  onMount(() => {
    const handleRateLimit = (event: CustomEvent<{ retryAfter?: number | null }>) => {
      setRateLimitNotice({ visible: true, retryAfter: event.detail?.retryAfter ?? null });
      setTimeout(() => setRateLimitNotice({ visible: false, retryAfter: null }), Math.min(10000, (event.detail?.retryAfter ?? 5) * 1000 + 4000));
    };
    window.addEventListener(RATE_LIMITED_EVENT, handleRateLimit as EventListener);
    onCleanup(() => window.removeEventListener(RATE_LIMITED_EVENT, handleRateLimit as EventListener));
  });

  // Load sidebar translations
  onMount(async () => {
    const translate = await getTFunction(locale);
    // Translations are applied via data-sidebar-i18n attributes in sidebar
  });

  // Load content types and taxonomies for sidebar
  onMount(async () => {
    try {
      const [types, tax] = await Promise.all([
        apiClient.getContentTypes(),
        apiClient.getTaxonomies().catch(() => []),
      ]);
      setPostTypes(types);
      setTaxonomies(tax);
      createIcons({ icons });
    } catch {
      // The rest of the sidebar remains usable while the API is booting.
    }
  });

  // Listen for content model changes
  onMount(() => {
    const handleChange = () => {
      // Reload content types
      apiClient.getContentTypes().then(setPostTypes).catch(() => {});
    };
    window.addEventListener('okcms:content-models-changed', handleChange);
    onCleanup(() => window.removeEventListener('okcms:content-models-changed', handleChange));
  });

  // Listen for locale changes
  onMount(() => {
    const handleLocaleChange = (event: CustomEvent<{ locale?: Locale }>) => {
      const newLocale = event.detail?.locale;
      if (newLocale) {
        void getTFunction(newLocale).then(translate => {
          document.querySelectorAll<HTMLElement>('[data-sidebar-i18n]').forEach(element => {
            const key = element.dataset['sidebarI18n'];
            if (key) element.textContent = translate(key);
          });
        });
      }
    };
    window.addEventListener('okcms:locale-changed', handleLocaleChange as EventListener);
    onCleanup(() => window.removeEventListener('okcms:locale-changed', handleLocaleChange as EventListener));
  });

  // Persist sidebar collapsed state
  onMount(() => {
    try {
      if (localStorage.getItem('sidebar-collapsed') === 'true') {
        setSidebarCollapsed(true);
        document.body.classList.add('sidebar-collapsed');
      }
    } catch {
      // storage unavailable
    }
  });

  // Toggle sidebar
  const toggleSidebar = () => {
    const collapsed = !sidebarCollapsed();
    setSidebarCollapsed(collapsed);
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    try {
      localStorage.setItem('sidebar-collapsed', String(collapsed));
    } catch {}
  };

  // Nav group toggles
  const toggleNavGroup = (group: string) => {
    setNavGroupsOpen(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const renderContentTypes = () => {
    return postTypes().map(type => {
      const attached = taxonomies().filter(tax => tax.attachTo?.includes(type.slug));
      return (
        <div class="nav-type-entry">
          <div class="nav-type-row">
            <A
              href={`/content/${encodeURIComponent(type.slug)}`}
              class={`nav-item nav-type-link ${pathname.startsWith(`/content/${type.slug}`) ? 'active' : ''}`}
              data-sidebar-i18n={type.pluralLabel || type.name}
            >
              <i data-lucide={type.menuIcon || 'box'} class="nav-type-icon" aria-hidden="true" />
              <span class="nav-label">{type.pluralLabel || type.name}</span>
            </A>
            {attached.length > 0 && (
              <div class="nav-taxonomy-menu" data-nav-submenu={type.slug}>
                {attached.map(taxonomy => (
                  <A
                    href={`/content/${encodeURIComponent(type.slug)}/taxonomy?taxonomy=${encodeURIComponent(taxonomy.slug)}`}
                    class={`nav-subitem ${pathname === `/content/${type.slug}/taxonomy` && new URLSearchParams(window.location.search).get('taxonomy') === taxonomy.slug ? 'active' : ''}`}
                    data-sidebar-i18n={taxonomy.labels?.['plural_name'] ?? taxonomy.labels?.['name'] ?? taxonomy.name}
                  >
                    {taxonomy.labels?.['plural_name'] ?? taxonomy.labels?.['name'] ?? taxonomy.name}
                  </A>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    });
  };

  return (
    <>
      <AdminBar />
      <div class="layout" data-session-state={sessionState} style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
        <div class="dashboard-body">
          <Sidebar
            collapsed={sidebarCollapsed()}
            onToggle={toggleSidebar}
            navActive={navActive}
            navGroupsOpen={navGroupsOpen()}
            onToggleNavGroup={toggleNavGroup}
            settingsChildren={settingsChildren}
            postTypes={postTypes}
            taxonomies={taxonomies}
            renderContentTypes={renderContentTypes}
            t={t}
          />

          <main class="main-content">
            <div class="content-wrapper">
              <div class="content">
                {typeof props.children === 'function' ? props.children() : props.children}

                {pathname === '/' && (
                  <div class="dashboard-widgets-area">
                    <div class="dashboard-widgets-grid">
                      <AtGlanceWidget />
                      <QuickDraftWidget />
                      <ActivityWidget />
                      <PluginDashboardWidgetsSlot />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
        <Footer />
        <RateLimitNotice visible={rateLimitNotice().visible} retryAfter={rateLimitNotice().retryAfter} />
      </div>
    </>
  );
}