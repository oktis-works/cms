import { MenuManager } from '../../components/apps/menus/MenuManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function MenusPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('menus.title')} description={t('menus.description')} />
      <MenuManager />
    </>
  );
}