import { ThemeManager } from '../../components/apps/themes/ThemeManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function ThemesPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('themes.title')} description={t('themes.description')} />
      <ThemeManager />
    </>
  );
}