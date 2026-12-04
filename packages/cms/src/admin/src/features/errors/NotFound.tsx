import { A } from '@solidjs/router';
import { Button } from '../../ui';

export function NotFound() {
  return (
    <div class="error-page">
      <div class="error-card">
        <h1>404</h1>
        <h2>Página não encontrada</h2>
        <p>A página que você procura não existe ou foi movida.</p>
        <div class="error-actions">
          <A href="/" class="btn btn-primary">
            Ir para o Dashboard
          </A>
          <Button variant="secondary" onClick={() => window.history.back()}>
            Voltar
          </Button>
        </div>
      </div>
    </div>
  );
}