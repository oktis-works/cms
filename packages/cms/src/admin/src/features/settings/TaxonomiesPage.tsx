import { TaxonomiesManager } from '../../components/apps/settings/TaxonomiesManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function TaxonomiesPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.taxonomies.title')} description={t('settings.taxonomies.description')} />
      <TaxonomiesManager />
    </>
  );
}