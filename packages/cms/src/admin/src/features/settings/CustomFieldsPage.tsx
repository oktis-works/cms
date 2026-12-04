import { FieldGroupList } from '../../components/field-builder/FieldGroupList';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function CustomFieldsPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('settings.customFields.title')} description={t('settings.customFields.description')} />
      <FieldGroupList />
    </>
  );
}