import { createSignal, onMount } from 'solid-js';
import { useParams, useNavigate } from '@solidjs/router';
import { UsersManager } from '../../components/apps/users/UsersManager';
import { PageHeader, PageContent, Card } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';
import { apiClient } from '../../lib/api';

export function UserDetailPage() {
  const params = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [user, setUser] = createSignal<any>(null);
  const [loading, setLoading] = createSignal(true);

  onMount(async () => {
    try {
      const userData = await apiClient.getUser(params['id'] as string);
      setUser(userData);
    } catch (err) {
      console.error('Failed to load user:', err);
    } finally {
      setLoading(false);
    }
  });

  if (loading()) {
    return (
      <>
        <PageHeader title={t('users.detail.loading')} />
        <PageContent>
          <Card><div class="card">{t('common.loading')}</div></Card>
        </PageContent>
      </>
    );
  }

  if (!user()) {
    return (
      <>
        <PageHeader title={t('users.detail.notFound')} />
        <PageContent>
          <Card><div class="notice notice--error">{t('users.detail.notFound')}</div></Card>
        </PageContent>
      </>
    );
  }

  return (
    <>
      <PageHeader title={user().name ?? ''} description={user().email} />
      <PageContent>
        <UsersManager />
      </PageContent>
    </>
  );
}