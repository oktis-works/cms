import { Suspense, lazy } from 'solid-js';
import { Router, Route, useParams } from '@solidjs/router';
import { createSignal, onMount } from 'solid-js';
import { SessionProvider } from './lib/session';
import { DashboardLayout } from './layouts/DashboardLayout';
import './styles/admin.css';

// Lazy-loaded feature routes
const Login = lazy(() => import('./features/auth/LoginPage').then(m => ({ default: m.LoginPage }))) as any;
const Dashboard = lazy(() => import('./features/dashboard/DashboardHome').then(m => ({ default: m.DashboardHome }))) as any;
const NotFound = lazy(() => import('./features/errors/NotFound').then(m => ({ default: m.NotFound }))) as any;

// Content feature routes
const ContentTypePage = lazy(() => import('./features/content/ContentTypePage').then(m => ({ default: m.ContentTypePage }))) as any;
const Editor = lazy(() => import('./features/content/Editor').then(m => ({ default: m.Editor }))) as any;

// Media routes
const MediaLibraryPage = lazy(() => import('./features/media/MediaLibraryPage').then(m => ({ default: m.MediaLibraryPage }))) as any;

// User routes
const UsersPage = lazy(() => import('./features/users/UsersPage').then(m => ({ default: m.UsersPage }))) as any;
const UserNewPage = lazy(() => import('./features/users/UserNewPage').then(m => ({ default: m.UserNewPage }))) as any;
const UserDetailPage = lazy(() => import('./features/users/UserDetailPage').then(m => ({ default: m.UserDetailPage }))) as any;

// Menu routes
const MenusPage = lazy(() => import('./features/menus/MenusPage').then(m => ({ default: m.MenusPage }))) as any;

// Comments routes
const CommentsPage = lazy(() => import('./features/comments/CommentsPage').then(m => ({ default: m.CommentsPage }))) as any;

// Plugin routes
const PluginsPage = lazy(() => import('./features/plugins/PluginsPage').then(m => ({ default: m.PluginsPage }))) as any;
const PluginPageHost = lazy(() => import('./ext/PluginPageHost').then(m => ({ default: m.PluginPageHost }))) as any;

// Theme routes
const ThemesPage = lazy(() => import('./features/themes/ThemesPage').then(m => ({ default: m.ThemesPage }))) as any;
const CustomizePage = lazy(() => import('./features/themes/CustomizePage').then(m => ({ default: m.CustomizePage }))) as any;

// Settings routes
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then(m => ({ default: m.SettingsPage }))) as any;
const ReadingPage = lazy(() => import('./features/settings/ReadingPage').then(m => ({ default: m.ReadingPage }))) as any;
const SeoPage = lazy(() => import('./features/settings/SeoPage').then(m => ({ default: m.SeoPage }))) as any;
const PostTypesPage = lazy(() => import('./features/settings/PostTypesPage').then(m => ({ default: m.PostTypesPage }))) as any;
const TaxonomiesPage = lazy(() => import('./features/settings/TaxonomiesPage').then(m => ({ default: m.TaxonomiesPage }))) as any;
const CustomFieldsPage = lazy(() => import('./features/settings/CustomFieldsPage').then(m => ({ default: m.CustomFieldsPage }))) as any;
const CustomFieldsEditPage = lazy(() => import('./features/settings/CustomFieldsEditPage').then(m => ({ default: m.CustomFieldsEditPage }))) as any;
const AccessPage = lazy(() => import('./features/settings/AccessPage').then(m => ({ default: m.AccessPage }))) as any;
const LogsPage = lazy(() => import('./features/settings/LogsPage').then(m => ({ default: m.LogsPage }))) as any;
const WebhooksPage = lazy(() => import('./features/settings/WebhooksPage').then(m => ({ default: m.WebhooksPage }))) as any;
const ApiKeysPage = lazy(() => import('./features/settings/ApiKeysPage').then(m => ({ default: m.ApiKeysPage }))) as any;

// Wrapper to pass route params as props
function EditorWrapper() {
  const params = useParams();
  return <Editor type={params['type'] as string} id={params['id'] as string | undefined} />;
}

// Plugin menu/submenu pages live at /plugins/<plugin>/<page>. The splat is the
// namespaced slug returned by GET /api/v1/plugins/extensions, so the host component
// can resolve the registered menu page and its componentId.
function PluginPageRoute() {
  const params = useParams();
  const slug = (params as Record<string, string | undefined>)['*'] ?? '';
  return <PluginPageHost slug={slug} />;
}

export default function App() {
  const [sessionReady, setSessionReady] = createSignal(false);
  // The SPA is served at /admin/ by the single-process server. Solid Router
  // needs the mount prefix to match deep links such as /admin/login.
  const routerBase =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/'))
      ? '/admin'
      : '';

  onMount(async () => {
    try {
      const { apiClient } = await import('./lib/api');
      await apiClient.init();
      await apiClient.installProactiveRefresh();
    } catch {
      // Falha ao inicializar a API (sem rede, CSRF indisponível, etc.). Ainda
      // assim libera o roteador: os guards de sessão tratam 401/indisponibilidade
      // e o usuário não fica preso na tela de carregamento para sempre.
    }
    setSessionReady(true);
  });

  return (
    <SessionProvider>
      <Suspense fallback={<div class="loading-screen">Carregando...</div>}>
        {sessionReady() && (
          <Router base={routerBase}>
            <Route path="/login" component={Login} />
            <Route path="/404" component={NotFound} />
            <Route path="/" component={DashboardLayout}>
              <Route path="" component={Dashboard} />
              <Route path="content/:type" component={ContentTypePage} />
              <Route path="content/:type/new" component={EditorWrapper} />
              <Route path="content/:type/edit/:id" component={EditorWrapper} />
              <Route path="content/:type/taxonomy" component={Dashboard} />
              <Route path="media" component={MediaLibraryPage} />
              <Route path="media/upload" component={MediaLibraryPage} />
              <Route path="menus" component={MenusPage} />
              <Route path="users" component={UsersPage} />
              <Route path="users/new" component={UserNewPage} />
              <Route path="users/:id" component={UserDetailPage} />
              <Route path="comments" component={CommentsPage} />
              <Route path="plugins" component={PluginsPage} />
              <Route path="plugins/*" component={PluginPageRoute} />
              <Route path="themes" component={ThemesPage} />
              <Route path="customize" component={CustomizePage} />
              <Route path="settings" component={SettingsPage} />
              <Route path="settings/general" component={SettingsPage} />
              <Route path="settings/reading" component={ReadingPage} />
              <Route path="settings/seo" component={SeoPage} />
              <Route path="settings/post-types" component={PostTypesPage} />
              <Route path="settings/taxonomies" component={TaxonomiesPage} />
              <Route path="settings/custom-fields" component={CustomFieldsPage} />
              <Route path="settings/custom-fields/:id" component={CustomFieldsEditPage} />
              <Route path="settings/access" component={AccessPage} />
              <Route path="settings/logs" component={LogsPage} />
              <Route path="settings/webhooks" component={WebhooksPage} />
              <Route path="settings/api-keys" component={ApiKeysPage} />
              <Route path="*" component={NotFound} />
            </Route>
          </Router>
        )}
      </Suspense>
    </SessionProvider>
  );
}