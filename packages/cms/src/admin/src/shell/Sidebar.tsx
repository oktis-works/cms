import { createSignal, onMount, type JSX } from 'solid-js';
import { A, useLocation } from '@solidjs/router';
import { createIcons, icons } from 'lucide';
import { apiClient } from '../lib/api';
import { useI18n } from '../i18n';
import { PluginExtensionsSlot } from '../ext/extensions';
import { adminHref } from '../lib/admin-base';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  navActive: {
    dashboard: boolean;
    media: boolean;
    users: boolean;
    menus: boolean;
    settings: boolean;
    plugins: boolean;
    themes: boolean;
    customize: boolean;
    comments: boolean;
  };
  navGroupsOpen: Record<string, boolean>;
  onToggleNavGroup: (group: string) => void;
  settingsChildren: Array<{ href: string; key: string; active: boolean }>;
  postTypes: () => Array<{ slug: string; name: string; pluralLabel: string; menuIcon?: string }>;
  taxonomies: () => Array<{ slug: string; name: string; labels?: Record<string, string>; attachTo?: string[] }>;
  renderContentTypes: () => JSX.Element | JSX.Element[] | null;
  t: (key: string) => string;
}

export function Sidebar(props: SidebarProps) {
  const location = useLocation();
  const { isRTL } = useI18n();
  const [pluginPages, setPluginPages] = createSignal<Array<{ slug: string; label: string; capability?: string }>>([]);

  onMount(async () => {
    try {
      const extensions = await apiClient.getAdminExtensions();
      setPluginPages(extensions.menuPages ?? []);
      createIcons({ icons });
    } catch {
      // Ignore errors - sidebar will render without plugin pages
    }
  });

  const pathname = location.pathname;

  const navItems = [
    { href: '/', label: props.t('layout.nav.dashboard'), icon: 'layout-grid', active: props.navActive.dashboard },
    { href: '/media', label: props.t('layout.nav.media'), icon: 'image', active: props.navActive.media },
    { href: '/users', label: props.t('layout.nav.users'), icon: 'users', active: props.navActive.users },
    { href: '/menus', label: props.t('layout.nav.menus'), icon: 'list', active: props.navActive.menus },
    { href: '/comments', label: props.t('layout.nav.comments'), icon: 'message-square', active: props.navActive.comments },
    { href: '/plugins', label: props.t('layout.nav.plugins'), icon: 'puzzle', active: props.navActive.plugins },
    { 
      href: '/themes', 
      label: props.t('layout.nav.themes'), 
      icon: 'palette', 
      active: props.navActive.themes,
      submenu: true,
      submenuItems: [
        { href: '/themes', label: props.t('layout.nav.themes'), active: props.navActive.themes },
        { href: '/customize', label: props.t('layout.nav.customize'), active: props.navActive.customize },
        { href: '/settings/reading', label: props.t('layout.nav.settings_reading'), active: props.navActive.settings && pathname === '/settings/reading' },
      ],
      group: 'themes'
    },
    { 
      href: '/settings', 
      label: props.t('layout.nav.settings'), 
      icon: 'settings', 
      active: props.navActive.settings,
      submenu: true,
      submenuItems: props.settingsChildren.map(c => ({ 
        href: c.href, 
        label: props.t(c.key), 
        active: c.active 
      })),
      group: 'settings'
    },
  ];

  return (
    <aside class={`sidebar ${props.collapsed ? 'collapsed' : ''}`} role="navigation" aria-label={props.t('layout.sidebarLabel')}>
      <div class="sidebar-header">
        <span class="sidebar-collapsed-brand" title={props.t('layout.appName')}>
          <img src={adminHref('/logo.svg')} width="28" height="28" alt="" />
        </span>
      </div>

      <nav class="sidebar-nav">
        {navItems.map((item) => {
          const isGroupOpen = props.navGroupsOpen[item.group ?? ''];
          
          if (item.submenu && item.submenuItems) {
            return (
              <div class={`nav-group ${props.navGroupsOpen[item.group ?? ''] ? 'open' : ''}`} data-nav-group={item.group}>
                <div class="nav-group-header">
                  <A 
                    href={item.href} 
                    class={`nav-item ${item.active ? 'active' : ''}`}
                    data-sidebar-i18n={item.label}
                  >
                    <i data-lucide={item.icon} class="nav-type-icon" aria-hidden="true" />
                    <span class="nav-label">{props.t(item.label)}</span>
                  </A>
                  <button 
                    class="nav-group-toggle" 
                    onClick={() => props.onToggleNavGroup(item.group!)}
                    aria-expanded={props.navGroupsOpen[item.group!]}
                    aria-label={props.t('layout.toggleGroup')}
                  >
                    <i data-lucide="chevron-down" aria-hidden="true" />
                  </button>
                </div>
                <div class="nav-submenu">
                  {item.submenuItems.map((sub) => (
                    <A 
                      href={sub.href} 
                      class={`nav-subitem ${sub.active ? 'active' : ''}`}
                      data-sidebar-i18n={sub.label}
                    >
                      {props.t(sub.label)}
                    </A>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <A 
              href={item.href} 
              class={`nav-item ${item.active ? 'active' : ''}`}
              data-sidebar-i18n={item.label}
            >
              <i data-lucide={item.icon} aria-hidden="true" />
              <span class="nav-label">{props.t(item.label)}</span>
            </A>
          );
        })}

        <div>
          {props.renderContentTypes() as any}
        </div>

        {props.postTypes().map((type) => {
          const attached = props.taxonomies().filter((tax) => tax.attachTo?.includes(type.slug));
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
                    {attached.map((taxonomy) => (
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
        })}

        {props.postTypes().length > 0 && <PluginExtensionsSlot />}
      </nav>
    </aside>
  );
}