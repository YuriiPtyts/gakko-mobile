import { useState } from 'react';
import { Text, View } from 'react-native';
import type { CoursePage, Source } from '../data/localFile';
import { universityPage } from '../data/safariArchive';
import { useI18n } from '../i18n/I18nProvider';
import { colors, fonts } from '../theme';

export default function UniversityLogin({ source = 'dashboard', course }: { source?: Source; course?: CoursePage }) {
  const { t } = useI18n();
  const [opened, setOpened] = useState(false);
  return <View style={{ gap: 12 }}>
    <Text style={{ color: colors.muted, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22 }}>{t('webSession')}</Text>
    <a href={universityPage(source, course)} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"
      onClick={() => setOpened(true)} aria-label={`${t('signIn')} · ${t('officialUniversityPage')} · gakko.pjwstk.edu.pl`}
      style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 48, padding: '0 12px', borderRadius: 4,
        backgroundColor: colors.accent, color: colors.surface, fontFamily: fonts.medium, fontSize: 15, textDecoration: 'none' }}>
      {t('signIn')} ↗
    </a>
    <Text accessibilityLiveRegion="polite" style={{ color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 19 }}>
      {opened ? t('afterWebLogin') : 'gakko.pjwstk.edu.pl'}
    </Text>
  </View>;
}
