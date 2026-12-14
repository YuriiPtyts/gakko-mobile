import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { safeBrowserUrl } from '../data/browserLinks';
import { useI18n } from '../i18n/I18nProvider';
import { colors } from '../theme';
import { styles } from './AcademicUI';

export default function BrowserLink({ url, label }: { url: string; label: string }) {
  const { t } = useI18n();
  const safe = safeBrowserUrl(url);
  if (!safe) return null;
  const host = new URL(safe).hostname;
  return <Pressable accessibilityRole="link" accessibilityLabel={t('browserLinkLabel', { label, host })} accessibilityHint={t('browserSessionHint')}
    style={({ pressed }) => [{ minHeight: 48, paddingVertical: 12, justifyContent: 'center' }, pressed && { backgroundColor: colors.pressed }]}
    onPress={() => Alert.alert(t('openBrowserTitle'), t('openBrowserBody', { host }), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('openBrowser'), onPress: () => { void Linking.openURL(safe).catch(() => Alert.alert(t('linkOpenFailed'), t('linkOpenFailedHint'))); } },
    ])}>
    <View style={{ gap: 4 }}><Text style={styles.link}>{label}</Text><Text style={styles.small}>{host} ↗</Text></View>
  </Pressable>;
}
