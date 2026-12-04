import { UserCreateForm } from '../../components/apps/users/UserCreateForm';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function UserNewPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('users.new.title')} description={t('users.new.description')} />
      <UserCreateForm />
    </>
  );
}