import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource, withSource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';
import { useI18n } from '../../i18n/I18nProvider';
import { keyedRecords, matchesSearch } from '../../data/listSearch';
import SearchField from '../../components/SearchField';
import BrowserLink from '../../components/BrowserLink';

export default withSource('announcements', 'generalAnnouncements', AnnouncementsScreen);
function AnnouncementsScreen() {
  const { t, locale } = useI18n();
  const state = useResource('announcements');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const records = useMemo(() => keyedRecords(state.data?.announcements ?? []), [state.data]);
  const filtered = records.filter(({ item }) => matchesSearch(query, item.title, item.author, item.body));
  return <AcademicFrame title={t('generalAnnouncements')} refreshing={state.loading} onRefresh={state.refresh}>
    {state.data && <>
      <SearchField value={query} onChange={value => { setQuery(value); setExpanded(null); }} label={t('announcementSearchLabel')} placeholder={t('announcementSearchPlaceholder')} />
      <Text style={styles.small} accessibilityLiveRegion="polite">{t('announcementResults', { count: new Intl.NumberFormat(locale).format(filtered.length) })}</Text>
    </>}
    {(state.loading || state.error || !filtered.length) && <Panel title={t('announcements')}>
      <LoadState {...state} empty={!filtered.length} emptyText={t(records.length ? 'noFilterResults' : 'noAnnouncements')} retry={state.refresh} />
    </Panel>}
    {filtered.map(({ item, key }) => <Panel key={key} title={item.title}>
      <Text style={[styles.small, { paddingTop: 12 }]}>{item.author}</Text>
      <Text selectable style={local.body} numberOfLines={expanded === key ? undefined : 5}>{item.body}</Text>
      {expanded === key && item.links.length > 0 && <>
        <Text style={styles.small}>{t('browserSessionHint')}</Text>
        {item.links.map(link => <BrowserLink key={link.url} url={link.url} label={link.label} />)}
      </>}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === key }}
        accessibilityLabel={t('announcementAction', { action: t(expanded === key ? 'collapse' : 'readMore'), title: item.title })}
        style={({ pressed }) => [local.expand, pressed && { backgroundColor: colors.pressed }]}
        onPress={() => setExpanded(current => current === key ? null : key)}>
        <Text style={styles.link}>{t(expanded === key ? 'collapse' : 'readMore')}</Text>
      </Pressable>
    </Panel>)}
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}

const local = StyleSheet.create({
  body: { paddingVertical: 12, fontFamily: fonts.regular, fontSize: 14, lineHeight: 23, color: colors.text },
  expand: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, marginLeft: -8 },
});
