import { PostTypesManager } from '../../components/apps/settings/PostTypesManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function PostTypesPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.postTypes.title')} description={t('settings.postTypes.description')} />
      <PostTypesManager />
    </>
  );
}