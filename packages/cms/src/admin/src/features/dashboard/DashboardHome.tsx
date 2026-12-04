import { useI18n } from '../../i18n';
import { AtGlanceWidget } from '../../components/dashboard-widgets/AtGlanceWidget';
import { QuickDraftWidget } from '../../components/dashboard-widgets/QuickDraftWidget';
import { ActivityWidget } from '../../components/dashboard-widgets/ActivityWidget';
import { PluginDashboardWidgetsSlot } from '../../ext/extensions';

export function DashboardHome() {
  const { t } = useI18n();

  return (
    <div class="dashboard-home">
      <AtGlanceWidget />
      <div class="dashboard-widgets-grid">
        <QuickDraftWidget />
        <ActivityWidget />
        <PluginDashboardWidgetsSlot />
      </div>
    </div>
  );
}