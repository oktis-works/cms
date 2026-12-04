import { ThemeCustomizer } from '../../components/apps/themes/ThemeCustomizer';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function CustomizePage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('themes.customize.title')} description={t('themes.customize.description')} />
      <ThemeCustomizer />
    </>
  );
}