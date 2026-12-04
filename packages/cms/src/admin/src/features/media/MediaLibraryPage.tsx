import { MediaLibrary } from '../../components/media/MediaLibrary';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function MediaLibraryPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('media.title')} description={t('media.description')} />
      <MediaLibrary />
    </>
  );
}