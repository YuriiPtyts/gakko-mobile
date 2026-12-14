import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';

export default function AnnouncementsScreen() {
  const state = useResource('announcements');
  const [expanded, setExpanded] = useState<number | null>(null);
  return <AcademicFrame title="Ogłoszenia ogólne Edux" refreshing={state.loading} onRefresh={state.refresh}>
    {(state.loading || state.error || !state.data?.announcements.length) && <Panel title="Ogłoszenia">
      <LoadState {...state} empty={!state.data?.announcements.length} emptyText="Brak ogłoszeń." retry={state.refresh} />
    </Panel>}
    {state.data?.announcements.map((item, i) => <Panel key={i} title={item.title}>
      <Text style={[styles.small, { paddingTop: 12 }]}>{item.author}</Text>
      <Text style={local.body} numberOfLines={expanded === i ? undefined : 5}>{item.body}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === i }}
        accessibilityLabel={`${expanded === i ? 'Zwiń' : 'Czytaj'}: ${item.title}`}
        style={({ pressed }) => [local.expand, pressed && { backgroundColor: colors.pressed }]}
        onPress={() => setExpanded(current => current === i ? null : i)}>
        <Text style={styles.link}>{expanded === i ? 'Zwiń' : 'Czytaj całość'}</Text>
      </Pressable>
    </Panel>)}
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}

const local = StyleSheet.create({
  body: { paddingVertical: 12, fontFamily: fonts.regular, fontSize: 14, lineHeight: 23, color: colors.text },
  expand: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, marginLeft: -8 },
});
