import { Icon } from '@/components/icon';
import { PRO_GOLD } from '@/lib/plan';
import { t, useLanguage } from '@/lib/i18n';

/** The gold crown that marks a Pro plugin or feature. */
export function ProCrown({ size = 14 }: { size?: number }) {
  useLanguage();
  return <Icon name='crown' size={size} color={PRO_GOLD} accessibilityLabel={t('Pro')} />;
}
