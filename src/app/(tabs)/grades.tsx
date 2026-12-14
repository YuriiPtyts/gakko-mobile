import { useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text, TextInput } from 'react-native';
import { AcademicFrame, Panel, LoadState, GradeRow, UpdatedAt } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';

export default function GradesScreen() {
  const state = useResource('grades');
  const [query, setQuery] = useState('');
  const [semester, setSemester] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const rows = state.data?.grades ?? [];
  const semesters = [...new Set(rows.map(g => g.semester).filter(Boolean))];
  const filtered = rows.map((grade, index) => ({ grade, index })).filter(({ grade }) =>
    (!semester || grade.semester === semester) && `${grade.course} ${grade.code} ${grade.lecturer}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));

  return <AcademicFrame title="Historia ocen" refreshing={state.loading} onRefresh={state.refresh}>
    {state.data && <>
      <TextInput value={query} onChangeText={value => { setQuery(value); setExpanded(null); }} placeholder="Szukaj przedmiotu lub prowadzącego"
        placeholderTextColor={colors.muted} accessibilityLabel="Szukaj w historii ocen" autoCorrect={false} style={local.search} clearButtonMode="while-editing" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.filters}>
        {['', ...semesters].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: semester === value }}
          style={({ pressed }) => [local.filter, semester === value && local.selected, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => { setSemester(value); setExpanded(null); }}>
          <Text style={[local.filterText, semester === value && { color: colors.accent }]}>{value || 'Wszystkie'}</Text>
        </Pressable>)}
      </ScrollView>
    </>}
    <Panel title={`Oceny${state.data ? ` (${filtered.length})` : ''}`}>
      <LoadState {...state} empty={!filtered.length} emptyText={rows.length ? 'Brak wyników dla wybranych filtrów.' : 'Brak ocen w historii.'} retry={state.refresh} />
      {filtered.map(({ grade, index }, i) => <GradeRow key={index} grade={grade} expanded={expanded === index}
        onPress={() => setExpanded(current => current === index ? null : index)} last={i === filtered.length - 1} />)}
    </Panel>
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}

const local = StyleSheet.create({
  search: { backgroundColor: colors.surface, fontFamily: fonts.regular, fontSize: 14, color: colors.text, padding: 14, minHeight: 48, borderRadius: 4, borderWidth: 1, borderColor: '#777E8D' },
  filters: { gap: 8 },
  filter: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: colors.surface, borderRadius: 4, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  selected: { borderColor: colors.accent },
  filterText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
});
