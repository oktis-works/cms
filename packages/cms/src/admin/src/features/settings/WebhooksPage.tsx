import { WebhooksManager } from '../../components/apps/settings/WebhooksManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function WebhooksPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.webhooks.title')} description={t('settings.webhooks.description')} />
      <WebhooksManager />
    </>
  );
}