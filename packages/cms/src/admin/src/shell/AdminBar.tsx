import { createSignal, onMount, onCleanup } from 'solid-js';
import { A, useNavigate } from '@solidjs/router';
import { useSession } from '../lib/session';
import { apiClient } from '../lib/api';
import { LocaleMenu } from './LocaleMenu';

interface AuditLogEntry {
  id?: string;
  action: string;
  resourceType: string;
  created_at?: string;
}

export function AdminBar() {
  const { user, logout } = useSession();
  const navigate = useNavigate();
  const [notifications, setNotifications] = createSignal<AuditLogEntry[]>([]);
  const [notificationsOpen, setNotificationsOpen] = createSignal(false);

  onMount(async () => {
    try {
      const logs = await apiClient.getAuditLogs(8);
      setNotifications(logs.data);
    } catch {
      // Ignore
    }
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header class="admin-bar" role="banner">
      <A href="/" class="admin-bar__brand">
        <span class="admin-bar__logo">📦</span>
        <span class="admin-bar__title">OkCMS</span>
      </A>

      <div class="admin-bar__actions">
        <div class="admin-bar__notifications" role="region" aria-label="Notificações">
          <button
            class="admin-bar__notification-btn"
            onClick={() => setNotificationsOpen(!notificationsOpen())}
            aria-expanded={notificationsOpen()}
            aria-label={`${notifications().length} notificações`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {notifications().length > 0 && <span class="admin-bar__badge">{notifications().length}</span>}
          </button>
          {notificationsOpen() && (
            <div class="admin-bar__notifications-dropdown">
              <div class="admin-bar__notifications-header">
                <h4>Notificações recentes</h4>
              </div>
              <ul class="admin-bar__notifications-list">
                {notifications().map((n, idx) => (
                  <li class="admin-bar__notification-item">
                    <span class="admin-bar__notification-action">{n.action}</span>
                    <span class="admin-bar__notification-resource">{n.resourceType}</span>
                    <time class="admin-bar__notification-time" dateTime={n.created_at ?? ''}>
                      {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                    </time>
                  </li>
                ))}
                {notifications().length === 0 && (
                  <li class="admin-bar__notification-empty">Nenhuma notificação</li>
                )}
              </ul>
            </div>
          )}
        </div>

        <LocaleMenu />

        <div class="admin-bar__user-menu">
          <button class="admin-bar__user-btn" aria-label="Menu do usuário">
            <div class="admin-bar__avatar">
              {user()?.avatar ? (
                <img src={user()!.avatar!} alt="" />
              ) : (
                <span>{user()?.name?.charAt(0).toUpperCase() ?? 'U'}</span>
              )}
            </div>
            <span class="admin-bar__user-name">{user()?.name ?? 'Usuário'}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <div class="admin-bar__user-dropdown">
            <div class="admin-bar__user-info">
              <strong>{user()?.name}</strong>
              <small>{user()?.email}</small>
            </div>
            <hr />
            <button class="admin-bar__dropdown-item" onClick={handleLogout}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Sair
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}