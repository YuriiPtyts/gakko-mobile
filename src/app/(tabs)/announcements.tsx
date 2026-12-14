import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';
import { useI18n } from '../../i18n/I18nProvider';

export default function AnnouncementsScreen() {
  const { t } = useI18n();
  const state = useResource('announcements');
  const [expanded, setExpanded] = useState<number | null>(null);
  return <AcademicFrame title={t('generalAnnouncements')} refreshing={state.loading} onRefresh={state.refresh}>
    {(state.loading || state.error || !state.data?.announcements.length) && <Panel title={t('announcements')}>
      <LoadState {...state} empty={!state.data?.announcements.length} emptyText={t('noAnnouncements')} retry={state.refresh} />
    </Panel>}
    {state.data?.announcements.map((item, i) => <Panel key={i} title={item.title}>
      <Text style={[styles.small, { paddingTop: 12 }]}>{item.author}</Text>
      <Text style={local.body} numberOfLines={expanded === i ? undefined : 5}>{item.body}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === i }}
        accessibilityLabel={t('announcementAction', { action: t(expanded === i ? 'collapse' : 'readMore'), title: item.title })}
        style={({ pressed }) => [local.expand, pressed && { backgroundColor: colors.pressed }]}
        onPress={() => setExpanded(current => current === i ? null : i)}>
        <Text style={styles.link}>{t(expanded === i ? 'collapse' : 'readMore')}</Text>
      </Pressable>
    </Panel>)}
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}

const local = StyleSheet.create({
  body: { paddingVertical: 12, fontFamily: fonts.regular, fontSize: 14, lineHeight: 23, color: colors.text },
  expand: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, marginLeft: -8 },
});
