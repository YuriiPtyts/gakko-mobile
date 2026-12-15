import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import BrowserLink from '../../components/BrowserLink';
import { ActionButton, IconButton } from '../../components/Controls';
import { styles } from '../../components/AcademicUI';
import { services } from '../../data/services';
import { useI18n } from '../../i18n/I18nProvider';

export default function ServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const service = services.find(entry => entry.id === id);
  const { t } = useI18n();
  return <>
    <Stack.Screen options={{ title: service ? t(service.title) : t('services'), headerBackVisible: false,
      headerLeft: () => <IconButton icon="chevron-back" label={t('services')} onPress={() => router.dismissTo('/services')} />, headerRight: () => null }} />
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.muted}>{t('servicesScope')}</Text>
      {service ? <View style={[styles.panel, { paddingHorizontal: 16 }]}>{service.destinations.map((destination, i) => <View key={i} style={i < service.destinations.length - 1 ? styles.divider : undefined}>
        {'route' in destination ? <ActionButton secondary label={t(destination.label)} onPress={() => router.dismissTo(destination.route)} />
          : <BrowserLink label={t(destination.label)} url={destination.url} />}
      </View>)}</View> : <Text style={styles.empty}>{t('serviceNotFound')}</Text>}
      <Text style={styles.small}>{t('servicesReadOnly')}</Text>
    </ScrollView>
  </>;
}
