import { CommentsManager } from '../../components/apps/comments/CommentsManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function CommentsPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('comments.title')} description={t('comments.description')} />
      <CommentsManager />
    </>
  );
}