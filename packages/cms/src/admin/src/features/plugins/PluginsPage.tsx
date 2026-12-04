import { PluginManager } from '../../components/apps/plugins/PluginManager';
import { PageHeader } from '../../components/shared/PageHeader';
import { useI18n } from '../../i18n';

export function PluginsPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader title={t('plugins.title')} description={t('plugins.description')} />
      <PluginManager />
    </>
  );
}