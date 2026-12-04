import { AccessManager } from '../../components/apps/settings/ResourceHubs';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function AccessPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.access.title')} description={t('settings.access.description')} />
      <AccessManager />
    </>
  );
}