import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { IconButton } from '../../components/Controls';
import CampusGuide from '../../components/CampusGuide';
import { colors } from '../../theme';
import { styles } from '../../components/AcademicUI';
import ServiceReader from '../../components/ServiceReader';
import { services, webServices } from '../../data/services';
import { SavedSource, ServiceSource } from '../../state/GakkoProvider';
import rules from '../../data/regulations.json';
import { useI18n } from '../../i18n/I18nProvider';

export default function ServiceScreen() {
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const service = (Platform.OS === 'web' ? webServices : services).find(entry => entry.id === id);
  const { t, language } = useI18n();
  const label = section === 'profileName' ? 'personalData' : section === 'invoiceParties' ? 'invoice' : section;
  const active = service?.destinations.length === 1 ? service.destinations[0] : service?.destinations.find(d => d.label === label);
  const back = () => {
    if (router.canGoBack()) router.back();
    else if (section && service) router.dismissTo({ pathname: '/service/[id]', params: { id: service.id } });
    else router.dismissTo('/services');
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingRight: 48, borderBottomWidth: 1, borderColor: colors.border }}>
      <IconButton icon="chevron-back" label={t('back')} onPress={back} />
      <Text accessibilityRole="header" style={[styles.pageTitle, { flex: 1, textAlign: 'center' }]}>{t(id === 'student-schedule' ? 'scheduleService' : service?.title ?? 'services')}</Text>
    </View>
    {id === 'classes' && section && <View style={{ flexDirection: 'row', paddingHorizontal: 12, borderBottomWidth: 1, borderColor: colors.border }}>
      {(['calendar', 'attendance', 'assessmentRules'] as const).map(key => <Pressable key={key} accessibilityRole="tab" aria-selected={key === section} accessibilityState={{ selected: key === section }}
        onPress={() => key === 'calendar' ? router.dismissTo('/timetable') : router.replace({ pathname: '/service/[id]', params: { id, section: key } })}
        style={{ flexGrow: 1, flexShrink: 1, justifyContent: 'center', minHeight: 48, padding: 6, borderBottomWidth: 2, borderColor: key === section ? colors.accent : 'transparent' }}>
        <Text style={[styles.muted, { textAlign: 'center', color: key === section ? colors.accent : colors.text }]}>{t(key === 'attendance' ? 'classesTab' : key)}</Text>
      </Pressable>)}
    </View>}
    {active && 'saved' in active ? <SavedSource key={active.saved} source={active.saved} title={t(active.label)} /> :
      active && 'reader' in active ? <ServiceSource key={`${active.reader}-${language}`} reader={active.reader} title={t(active.label)}><ServiceReader reader={active.reader} title={t(active.label)} /></ServiceSource> :
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {active && 'document' in active ? active.document !== 'rules' ? <CampusGuide card={active.document === 'card'} /> : <>
          <Text style={styles.small}>{t('ruleSource')}</Text>
          {rules.map((page, i) => <View key={i} style={[styles.panel, { padding: 16 }]}><Text selectable style={styles.muted}>{page}</Text></View>)}
        </> : service ? <>
          <View style={[styles.panel, { paddingHorizontal: 16 }]}>{service.destinations.map((destination, i) =>
            <View key={destination.label} style={i < service.destinations.length - 1 ? styles.divider : undefined}>
              {'unavailable' in destination ? <View style={styles.gradeRow}><Text style={styles.rowTitle}>{t(destination.label)} · {t('unavailable')}</Text><Text style={styles.muted}>{t(destination.unavailable)}</Text></View>
                : <Pressable accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 8, paddingVertical: 12, backgroundColor: pressed ? colors.pressed : colors.surface })}
                    onPress={() => 'route' in destination ? router.dismissTo(destination.route) : router.push({ pathname: '/service/[id]', params: { id, section: destination.label } })}>
                    <Text style={[styles.rowTitle, { flex: 1 }]}>{t(destination.label)}</Text>
                    {'document' in destination && <Text style={styles.small}>{t('guide')}</Text>}
                    <Ionicons name="chevron-forward" size={17} color={colors.accent} accessible={false} />
                  </Pressable>}
            </View>)}</View>
        </> : <Text style={styles.empty}>{t('serviceNotFound')}</Text>}
      </ScrollView>}
  </SafeAreaView>;
}
