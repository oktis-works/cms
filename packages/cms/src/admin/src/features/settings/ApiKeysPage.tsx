import { ApiKeysManager } from '../../components/apps/settings/ApiKeysManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function ApiKeysPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.apiKeys.title')} description={t('settings.apiKeys.description')} />
      <ApiKeysManager />
    </>
  );
}