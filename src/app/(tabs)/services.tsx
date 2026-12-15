import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import SearchField from '../../components/SearchField';
import { styles } from '../../components/AcademicUI';
import { services as nativeServices, webServices, type Destination } from '../../data/services';
import { matchesSearch } from '../../data/listSearch';
import { translate, type MessageKey } from '../../i18n/messages';
import { useI18n } from '../../i18n/I18nProvider';
import { colors, fonts } from '../../theme';

export default function ServicesScreen() {
  const services = Platform.OS === 'web' ? webServices : nativeServices;
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const matches = (label: MessageKey) => matchesSearch(query, translate('en', label), translate('pl', label));
  const filtered = services.flatMap<{ service: typeof services[number]; page?: Destination }>(service =>
    matches(service.title) ? [{ service }] : service.destinations.filter(d => matches(d.label)).map(page => ({ service, page })));
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.pageTitle}>{t('services')}</Text>
    <SearchField value={query} onChange={setQuery} label={t('searchServices')} placeholder={t('searchServices')} />
    <Text style={styles.small}>{t('servicesScope')}</Text>
    {(['home', 'learning', 'student', 'remaining'] as const).map(group => {
      const entries = filtered.filter(({ service }) => service.group === group);
      if (!entries.length) return null;
      return <View key={group} style={{ gap: 8 }}>
        {group !== 'home' && <Text accessibilityRole="header" style={local.group}>{t(group === 'learning' ? 'learningGroup' : group === 'student' ? 'studentGroup' : 'remainingGroup')}</Text>}
        <View style={styles.panel}>{entries.map(({ service, page }, i) => <Pressable key={`${service.id}-${page?.label ?? ''}`} accessibilityRole="button"
          style={({ pressed }) => [local.row, i < entries.length - 1 && styles.divider, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => {
            const target = page ?? (service.destinations.length === 1 ? service.destinations[0] : null);
            if (target && 'route' in target) router.navigate(target.route);
            else router.push({ pathname: '/service/[id]', params: { id: service.id,
              ...(page && service.destinations.length > 1 ? { section: page.label } : {}),
            } });
          }}>
          <Ionicons name={service.icon} color={colors.muted} size={22} accessible={false} aria-hidden />
          {page ? <View style={{ flex: 1 }}><Text style={styles.small}>{t(service.title)}</Text><Text style={styles.rowTitle}>{t(page.label)}</Text></View>
            : <Text style={local.label}>{t(service.title)}</Text>}
          {service.id === 'bonsai' && <Text style={styles.small}>{t('guide')}</Text>}
          {(page ? 'unavailable' in page : service.destinations.every(d => 'unavailable' in d)) && <Text style={styles.small}>{t('unavailable')}</Text>}
          <Ionicons name="chevron-forward" color={colors.muted} size={16} accessible={false} aria-hidden />
        </Pressable>)}</View>
      </View>;
    })}
    {!filtered.length && <Text style={styles.empty}>{t('noFilterResults')}</Text>}
  </ScrollView>;
}

const local = StyleSheet.create({
  group: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, paddingHorizontal: 2, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16, paddingVertical: 14 },
  label: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.text },
});
