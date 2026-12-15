import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { ActivityIndicator, View } from 'react-native';
import { IconButton } from '../components/Controls';
import { MotionProvider, useMotion } from '../components/Motion';
import { GakkoProvider } from '../state/GakkoProvider';
import { colors, fonts } from '../theme';
import { I18nProvider, useI18n } from '../i18n/I18nProvider';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold });
  if (!loaded && !error) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={colors.accent} /></View>;
  return <I18nProvider><MotionProvider><ApplicationLayout /></MotionProvider></I18nProvider>;
}

function ApplicationLayout() {
  const { t } = useI18n();
  const motion = useMotion();
  return (
    <GakkoProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        animation: motion ? 'default' : 'none',
        contentStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.medium },
        headerRight: () => <IconButton icon="close-outline" label={t('close')} onPress={() => router.dismissTo('/')} />,
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="service/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: t('accountPrivacy'), presentation: 'modal', headerBackVisible: false, headerLeft: () => null }} />
      </Stack>
    </GakkoProvider>
  );
}
