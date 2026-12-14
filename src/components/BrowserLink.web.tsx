import { safeBrowserUrl } from '../data/browserLinks';
import { useI18n } from '../i18n/I18nProvider';
import { colors, fonts } from '../theme';

export default function BrowserLink({ url, label }: { url: string; label: string }) {
  const { t } = useI18n();
  const safe = safeBrowserUrl(url);
  if (!safe) return null;
  const host = new URL(safe).hostname;
  return <a href={safe} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={t('browserLinkLabel', { label, host })}
    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4, minHeight: 48, padding: '12px 0', boxSizing: 'border-box',
      textDecoration: 'none', overflowWrap: 'anywhere', fontFamily: fonts.medium, fontSize: 12, color: colors.accent }}>
    <span style={{ textDecoration: 'underline' }}>{label}</span><span style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>{host} ↗</span>
  </a>;
}
