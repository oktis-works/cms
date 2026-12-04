import { ReadingSettings } from '../../components/apps/settings/ReadingSettings';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function ReadingPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.reading.title')} description={t('settings.reading.description')} />
      <ReadingSettings />
    </>
  );
}