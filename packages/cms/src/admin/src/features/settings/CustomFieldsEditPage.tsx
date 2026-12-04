import { createSignal, onMount } from 'solid-js';
import { useParams, useNavigate } from '@solidjs/router';
import { FieldGroupEditor } from '../../components/field-builder/FieldGroupEditor';
import { PageHeader, PageContent, Card } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';
import { apiClient } from '../../lib/api';

export function CustomFieldsEditPage() {
  const params = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [fieldGroup, setFieldGroup] = createSignal<any>(null);
  const [loading, setLoading] = createSignal(true);

  onMount(async () => {
    try {
      const data = await apiClient.getFieldGroup(params['id'] as string);
      setFieldGroup(data);
    } catch (err) {
      console.error('Failed to load field group:', err);
    } finally {
      setLoading(false);
    }
  });

  if (loading()) {
    return (
      <>
        <PageHeader title={t('settings.customFields.loading')} />
        <PageContent>
          <Card><div class="card">{t('common.loading')}</div></Card>
        </PageContent>
      </>
    );
  }

  if (!fieldGroup()) {
    return (
      <>
        <PageHeader title={t('settings.customFields.notFound')} />
        <PageContent>
          <Card><div class="notice notice--error">{t('settings.customFields.notFound')}</div></Card>
        </PageContent>
      </>
    );
  }

  return (
    <>
      <PageHeader title={fieldGroup().title ?? ''} description={t('settings.customFields.edit.description')} />
      <PageContent>
        <FieldGroupEditor groupId={params['id'] as string} />
      </PageContent>
    </>
  );
}