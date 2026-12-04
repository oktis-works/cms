import { GeneralSettings } from '../../components/apps/settings/GeneralSettings';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function SettingsPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.general.title')} description={t('settings.general.description')} />
      <GeneralSettings />
    </>
  );
}