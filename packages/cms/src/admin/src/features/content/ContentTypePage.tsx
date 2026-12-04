import { createSignal, onMount, Show } from 'solid-js';
import { useParams } from '@solidjs/router';
import { apiClient, type ContentType } from '../../lib/api';
import { useI18n } from '../../i18n';
import { ContentList } from './ContentList';
import { Editor } from './Editor';

export function ContentTypePage() {
  const params = useParams();
  const { t } = useI18n();
  const [type, setType] = createSignal<ContentType | null>(null);
  const [error, setError] = createSignal('');

  onMount(async () => {
    try {
      const match = (await apiClient.getContentTypes()).find((entry) => entry.slug === params['type']);
      if (!match) {
        setError(t('content.list.typeNotFound'));
        return;
      }
      setType(match);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  });

  return (
    <Show when={type()} fallback={error() ? <div class="notice notice--error">{error()}</div> : <div class="card">{t('common.loading')}</div>}>
      {(current) => (
        <Show
          when={current().singleton}
          fallback={<ContentList contentType={current().slug} />}
        >
          <Editor initialType={current().slug} singleton />
        </Show>
      )}
    </Show>
  );
}