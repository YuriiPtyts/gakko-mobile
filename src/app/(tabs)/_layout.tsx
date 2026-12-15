import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from '../../components/Controls';
import { useMotion } from '../../components/Motion';
import { colors, fonts } from '../../theme';
import { useI18n } from '../../i18n/I18nProvider';

export default function TabLayout() {
  const { t } = useI18n();
  const motion = useMotion();
  return (
    <Tabs screenOptions={{
      animation: motion ? 'fade' : 'none',
      headerTitle: () => <View style={styles.brand}><Text style={styles.wordmark}>GAKKO</Text><Text style={styles.university}>PJATK</Text></View>,
      headerRight: () => <IconButton icon="person-circle-outline" label={t('accountPrivacy')} onPress={() => router.push('/settings')} />,
      headerStyle: { backgroundColor: colors.surface },
      headerShadowVisible: false,
      tabBarActiveTintColor: colors.accent,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 18 },
      tabBarStyle: { minHeight: 58, borderTopColor: colors.border, backgroundColor: colors.surface },
      tabBarHideOnKeyboard: true,
    }}>
      <Tabs.Screen name="index" options={{ title: t('dashboard'), tabBarLabel: t('homeTab'), tabBarAccessibilityLabel: t('dashboard'), tabBarIcon: ({ focused, size }) => <Ionicons accessible={false} name={focused ? 'grid' : 'grid-outline'} color={focused ? colors.accent : colors.muted} size={size} /> }} />
      <Tabs.Screen name="timetable" options={{ title: t('timetable'), tabBarLabel: t('weekTab'), tabBarAccessibilityLabel: t('timetable'), tabBarIcon: ({ focused, size }) => <Ionicons accessible={false} name={focused ? 'calendar' : 'calendar-outline'} color={focused ? colors.accent : colors.muted} size={size} /> }} />
      <Tabs.Screen name="grades" options={{ title: t('grades'), tabBarAccessibilityLabel: t('grades'), tabBarIcon: ({ focused, size }) => <Ionicons accessible={false} name={focused ? 'school' : 'school-outline'} color={focused ? colors.accent : colors.muted} size={size} /> }} />
      <Tabs.Screen name="announcements" options={{ title: t('announcements'), tabBarLabel: t('announcementsTab'), tabBarAccessibilityLabel: t('announcements'), tabBarIcon: ({ focused, size }) => <Ionicons accessible={false} name={focused ? 'megaphone' : 'megaphone-outline'} color={focused ? colors.accent : colors.muted} size={size} /> }} />
      <Tabs.Screen name="services" options={{ title: t('services'), tabBarLabel: t('moreTab'), tabBarAccessibilityLabel: t('services'), tabBarIcon: ({ focused, size }) => <Ionicons accessible={false} name={focused ? 'apps' : 'apps-outline'} color={focused ? colors.accent : colors.muted} size={size} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  wordmark: { fontFamily: fonts.semibold, fontSize: 20, color: colors.brand },
  university: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
