import { createSignal, onMount, onCleanup, type JSX } from 'solid-js';
import { A, useLocation, useNavigate } from '@solidjs/router';
import { Sidebar } from './Sidebar';
import { AdminBar } from './AdminBar';
import { Footer } from './Footer';
import { RateLimitNotice } from './RateLimitNotice';
import { useSession } from '../lib/session';
import { useI18n } from '../i18n';
import { apiClient, RATE_LIMITED_EVENT } from '../lib/api';

interface AppShellProps {
  children?: any;
}

export function AppShell(props: AppShellProps) {
  const { isAuthenticated } = useSession();
  const { t, locale, isRTL } = useI18n();
  const [sidebarOpen, setSidebarOpen] = createSignal(false);
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(false);
  const [rateLimited, setRateLimited] = createSignal(false);
  const [retryAfter, setRetryAfter] = createSignal<number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  onMount(() => {
    const handleRateLimit = (e: CustomEvent<{ retryAfter?: number | null }>) => {
      setRetryAfter(e.detail?.retryAfter ?? 5);
      setRateLimited(true);
      setTimeout(() => setRateLimited(false), (e.detail?.retryAfter ?? 5) * 1000);
    };
    window.addEventListener(RATE_LIMITED_EVENT, handleRateLimit as EventListener);
    onCleanup(() => window.removeEventListener(RATE_LIMITED_EVENT, handleRateLimit as EventListener));
  });

  if (!isAuthenticated()) {
    navigate('/login', { replace: true });
    return null;
  }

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

  const [postTypes, setPostTypes] = createSignal<Array<{ slug: string; name: string; pluralLabel: string; menuIcon?: string }>>([]);
  const [taxonomies, setTaxonomies] = createSignal<Array<{ slug: string; name: string; labels?: Record<string, string>; attachTo?: string[] }>>([]);
  const [navGroupsOpen, setNavGroupsOpen] = createSignal<Record<string, boolean>>({
    settings: false,
    themes: false,
  });

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen());
  };

  const toggleNavGroup = (group: string) => {
    setNavGroupsOpen(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const renderContentTypes = (): JSX.Element => {
    return <div /> as any; // Simplified for now
  };

  return (
    <div class="app-shell" style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      <RateLimitNotice visible={rateLimited()} retryAfter={retryAfter()} />
      <AdminBar />
      <div class="app-shell__inner">
        <Sidebar
          collapsed={false}
          onToggle={toggleSidebar}
          navActive={navActive}
          navGroupsOpen={navGroupsOpen()}
          onToggleNavGroup={toggleNavGroup}
          settingsChildren={settingsChildren}
          postTypes={() => []}
          taxonomies={() => []}
          renderContentTypes={() => <div /> as JSX.Element}
          t={t}
        />
        <main class="app-shell__main" role="main">
          {props.children}
        </main>
      </div>
      <Footer />
    </div>
  );
}