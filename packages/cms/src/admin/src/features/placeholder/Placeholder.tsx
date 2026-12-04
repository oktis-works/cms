import { createSignal, onMount } from 'solid-js';
import { useNavigate, useParams } from '@solidjs/router';
import { Card, Button } from '../../ui';
import { apiClient } from '../../lib/api';
import { useSession } from '../../lib/session';

export function Placeholder() {
  const navigate = useNavigate();
  const params = useParams();
  const { isAuthenticated } = useSession();
  const [loading, setLoading] = createSignal(false);
  const [data, setData] = createSignal<any>(null);

  onMount(async () => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true });
      return;
    }
    setLoading(true);
    try {
      const path = window.location.pathname;
      if (path.startsWith('/content/')) {
        const type = params['type'];
        const content = await apiClient.getContent({ type, limit: 10 });
        setData(content);
      } else if (path.startsWith('/media')) {
        const media = await apiClient.listMedia({ limit: 10 });
        setData(media);
      } else if (path.startsWith('/users')) {
        const users = await apiClient.listUsers({ limit: 10 });
        setData(users);
      }
    } catch (e) {
      console.error('Failed to load data:', e);
    } finally {
      setLoading(false);
    }
  });

  return (
    <div class="placeholder-page">
      <header class="page-header">
        <h1>Página em Desenvolvimento</h1>
        <p>Esta funcionalidade está sendo migrada para o novo SPA Solid.</p>
      </header>

      <Card title="Status da Migração">
        <div class="placeholder-content">
          <div class="progress-bar">
            <div class="progress-fill" style="width: 40%"></div>
          </div>
          <p>40% completo - Funcionalidades principais do admin sendo portadas</p>

          <h3>Próximos passos:</h3>
          <ul>
            <li>Portar Content Editor (B-03)</li>
            <li>Portar Media Library (C-01)</li>
            <li>Portar User Management (D-01..D-03)</li>
            <li>Portar Settings (E-01..E-09)</li>
            <li>Portar Theme Customizer (F-02)</li>
            <li>Portar Plugin Admin (G-01..G-07)</li>
          </ul>

          <div class="placeholder-actions">
            <Button variant="secondary" onClick={() => navigate('/')}>
              Voltar ao Dashboard
            </Button>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Recarregar
            </Button>
          </div>
        </div>
      </Card>

      {data() && (
        <Card title="Dados Carregados (Preview)">
          <pre class="json-preview">{JSON.stringify(data(), null, 2)}</pre>
        </Card>
      )}
    </div>
  );
}