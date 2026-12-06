import { createSignal, onMount } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useI18n } from '../../i18n';
import { apiClient } from '../../lib/api';
import { BaseLayout } from '../../layouts/BaseLayout';
import { adminHref } from '../../lib/admin-base';

export function LoginPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [email, setEmail] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [error, setError] = createSignal('');
  const [loading, setLoading] = createSignal(false);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await apiClient.login({ email: email(), password: password() });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('login.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseLayout title={t('login.title')}>
      <div class="login-page">
        <div class="login-card">
          <div class="login-header">
            <div class="logo">
              <img src={adminHref('/logo.svg')} width="96" height="96" alt="OkCMS" />
            </div>
            <p>{t('login.subtitle')}</p>
          </div>

          <form class="login-form" onSubmit={handleSubmit}>
            <div class="form-group">
              <label for="email">{t('login.email')}</label>
              <input
                type="email"
                id="email"
                name="email"
                class="input"
                required
                placeholder="admin@example.com"
                autocomplete="email"
                value={email()}
                onInput={e => setEmail(e.currentTarget.value)}
              />
            </div>

            <div class="form-group">
              <label for="password">{t('login.password')}</label>
              <input
                type="password"
                id="password"
                name="password"
                class="input"
                required
                placeholder="••••••••"
                autocomplete="current-password"
                value={password()}
                onInput={e => setPassword(e.currentTarget.value)}
              />
            </div>

            {error() && <div class="error-message" role="alert">{error()}</div>}

            <button type="submit" class="btn btn-primary" disabled={loading()}>
              <span>{loading() ? t('login.loading') : t('login.submit')}</span>
              {loading() && <span class="spinner" aria-hidden="true" />}
            </button>
          </form>
        </div>
      </div>
    </BaseLayout>
  ) as any;
}