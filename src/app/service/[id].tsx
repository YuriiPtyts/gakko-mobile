import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { ActionButton, IconButton } from '../../components/Controls';
import { styles } from '../../components/AcademicUI';
import ServiceReader from '../../components/ServiceReader';
import { services } from '../../data/services';
import rules from '../../data/regulations.json';
import { useI18n } from '../../i18n/I18nProvider';

export default function ServiceScreen() {
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const service = services.find(entry => entry.id === id);
  const { t, language } = useI18n();
  const active = service?.destinations.length === 1 ? service.destinations[0] : service?.destinations.find(d => d.label === section);
  const back = () => {
    if (section && service) router.dismissTo({ pathname: '/service/[id]', params: { id: service.id } });
    else router.dismissTo('/services');
  };
  return <>
    <Stack.Screen options={{ title: service ? t(service.title) : t('services'), headerBackVisible: false,
      headerLeft: () => <IconButton icon="chevron-back" label={t(section && service ? service.title : 'services')} onPress={back} />, headerRight: () => null }} />
    {active && 'reader' in active ? <ServiceReader key={`${active.reader}-${language}`} reader={active.reader} title={t(active.label)} /> :
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {active && 'document' in active ? <>
          <Text style={styles.small}>{t('ruleSource')}</Text>
          {rules.map((page, i) => <View key={i} style={[styles.panel, { padding: 16 }]}><Text selectable style={styles.muted}>{page}</Text></View>)}
        </> : service ? <>
          <View style={[styles.panel, { paddingHorizontal: 16 }]}>{service.destinations.map((destination, i) =>
            <View key={destination.label} style={i < service.destinations.length - 1 ? styles.divider : undefined}>
              {'unavailable' in destination ? <View style={styles.gradeRow}><Text style={styles.rowTitle}>{t(destination.label)} · {t('unavailable')}</Text><Text style={styles.muted}>{t(destination.unavailable)}</Text></View>
                : <ActionButton secondary label={t(destination.label)} onPress={() => 'route' in destination ? router.dismissTo(destination.route) : router.push({ pathname: '/service/[id]', params: { id, section: destination.label } })} />}
            </View>)}</View>
          <Text style={styles.small}>{t('servicesReadOnly')}</Text>
        </> : <Text style={styles.empty}>{t('serviceNotFound')}</Text>}
      </ScrollView>}
  </>;
}
