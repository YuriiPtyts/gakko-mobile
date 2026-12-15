import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '../components/Controls';
import { useGakko } from '../state/GakkoProvider';
import { colors, fonts } from '../theme';
import { useI18n } from '../i18n/I18nProvider';
import LanguagePicker from '../components/LanguagePicker';
import UniversityLogin from '../components/UniversityLogin';

export default function SettingsScreen() {
  const { t, storageError } = useI18n();
  const { status, signIn, signOut } = useGakko();
  const login = () => { router.dismissTo('/'); signIn(); };
  return <SafeAreaView style={local.screen} edges={['bottom', 'left', 'right']}>
    <ScrollView contentContainerStyle={local.content}>
      <View style={local.section}>
        <Text accessibilityRole="header" style={local.heading}>{t('language')}</Text>
        <LanguagePicker />
        <Text style={local.text}>{t('languageScope')}</Text>
        <Text accessibilityLiveRegion="polite" style={local.note}>{t(storageError ? 'languageSaveFailed' : 'languageSaved')}</Text>
      </View>
      <View style={local.section}>
        <Text accessibilityRole="header" style={local.heading}>{t('account')}</Text>
        {Platform.OS === 'web' ? <UniversityLogin /> : <Text style={local.text}>{t(status === 'signing-out' ? 'signingOut' : status === 'logout-error' ? 'logoutFailure' : status === 'ready' ? 'connected' : 'signedOut')}</Text>}
        {Platform.OS !== 'web' && status !== 'signing-out' && (status === 'ready'
          ? <ActionButton label={t('signOut')} secondary onPress={() => Alert.alert(t('signOutTitle'), t('signOutBody'), [
            { text: t('cancel'), style: 'cancel' }, { text: t('confirmSignOut'), style: 'destructive', onPress: signOut },
          ])} />
          : <ActionButton label={t(status === 'logout-error' ? 'retrySignOut' : 'signIn')} onPress={status === 'logout-error' ? signOut : login} />)}
      </View>
      <View style={local.section}>
        <Text accessibilityRole="header" style={local.heading}>{t('readOnly')}</Text>
        <Text style={local.text}>{t('readOnlyDescription')}</Text>
      </View>
      <Text style={local.text}>{t(Platform.OS === 'web' ? 'webPreview' : 'privacy')}</Text>
      <Text style={local.note}>{t('unofficial')}</Text>
    </ScrollView>
  </SafeAreaView>;
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20, width: '100%', maxWidth: 600, alignSelf: 'center' },
  section: { backgroundColor: colors.surface, borderRadius: 4, padding: 16, gap: 12 },
  heading: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  text: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 22, color: colors.muted },
  note: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, color: colors.muted },
});
