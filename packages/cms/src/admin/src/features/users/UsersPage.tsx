import { UsersManager } from '../../components/apps/users/UsersManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function UsersPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.description')} />
      <UsersManager />
    </>
  );
}