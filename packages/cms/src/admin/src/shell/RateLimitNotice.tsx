import { createSignal, onMount, onCleanup } from 'solid-js';
import { useI18n, getTFunction, type Locale } from '../i18n';

interface RateLimitNoticeProps {
  visible: boolean;
  retryAfter: number | null;
}

export function RateLimitNotice(props: RateLimitNoticeProps) {
  const { t, locale } = useI18n();
  const [retryAfter, setRetryAfter] = createSignal(0);
  const [noticeText, setNoticeText] = createSignal('');

  onMount(() => {
    if (!props.visible) return;
    setRetryAfter(props.retryAfter ?? 5);
    getTFunction(locale).then(translate => {
      setNoticeText(props.retryAfter
        ? translate('rateLimit.noticeRetry', { seconds: props.retryAfter })
        : translate('rateLimit.notice'));
    });
    const handleRateLimit = (e: CustomEvent) => {
      setRetryAfter(e.detail.retryAfter ?? 5);
      getTFunction(locale).then(translate => {
        setNoticeText(translate('rateLimit.noticeRetry', { seconds: e.detail.retryAfter ?? 5 }));
      });
    };
    window.addEventListener('okcms:rate-limited', handleRateLimit as EventListener);
    onCleanup(() => window.removeEventListener('okcms:rate-limited', handleRateLimit as EventListener));
  });

  if (!props.visible) return null;

  return (
    <div class="rate-limit-notice" role="alert" aria-live="polite">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{noticeText() || `Muitas requisições. Aguarde {retryAfter()}s antes de tentar novamente.`}</span>
    </div>
  );
}