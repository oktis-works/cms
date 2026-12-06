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
              <span>{loading() ? t('common.loading') : t('login.submit')}</span>
              {loading() && <span class="spinner" aria-hidden="true" />}
            </button>
          </form>
        </div>
      </div>
      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--color-bg);
          padding: var(--space-4);
        }
        .login-card {
          width: 100%;
          max-width: 400px;
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-lg);
          padding: var(--space-8);
          box-shadow: var(--shadow-md);
        }
        .login-header {
          text-align: center;
          margin-bottom: var(--space-6);
        }
        .logo {
          margin-bottom: var(--space-4);
        }
        .login-header p {
          color: var(--color-text-secondary);
          font-size: 14px;
          margin: 0;
        }
        .login-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .form-group label {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text);
        }
        .input {
          width: 100%;
          padding: var(--space-2) var(--space-3);
          font-size: 14px;
          color: var(--color-text);
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          box-sizing: border-box;
        }
        .input:focus {
          outline: none;
          border-color: var(--color-primary);
          ring: var(--shadow-sm);
        }
        .error-message {
          background: var(--color-danger-light);
          color: var(--color-danger);
          padding: var(--space-2) var(--space-3);
          border-radius: var(--radius-md);
          font-size: 13px;
          margin-bottom: var(--space-2);
        }
        .btn {
          width: 100%;
          padding: var(--space-2) var(--space-3);
          font-size: 14px;
          font-weight: 500;
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: background-color var(--transition-fast);
          border: none;
          box-sizing: border-box;
        }
        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .btn-primary {
          background: var(--color-primary);
          color: var(--color-text-inverse);
        }
        .btn-primary:hover:not(:disabled) {
          background: var(--color-primary-hover);
        }
        .spinner {
          display: inline-block;
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: var(--color-text-inverse);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin-right: var(--space-1);
          vertical-align: middle;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </BaseLayout>
  ) as any;
}