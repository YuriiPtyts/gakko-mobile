import { useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text, TextInput } from 'react-native';
import { AcademicFrame, Panel, LoadState, GradeRow, UpdatedAt } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';
import { useI18n } from '../../i18n/I18nProvider';

export default function GradesScreen() {
  const { t, locale } = useI18n();
  const state = useResource('grades');
  const [query, setQuery] = useState('');
  const [semester, setSemester] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const rows = state.data?.grades ?? [];
  const semesters = [...new Set(rows.map(g => g.semester).filter(Boolean))];
  const filtered = rows.map((grade, index) => ({ grade, index })).filter(({ grade }) =>
    (!semester || grade.semester === semester) && `${grade.course} ${grade.code} ${grade.lecturer}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));

  return <AcademicFrame title={t('gradeHistory')} refreshing={state.loading} onRefresh={state.refresh}>
    {state.data && <>
      <TextInput value={query} onChangeText={value => { setQuery(value); setExpanded(null); }} placeholder={t('gradeSearchPlaceholder')}
        placeholderTextColor={colors.muted} accessibilityLabel={t('gradeSearchLabel')} autoCorrect={false} style={local.search} clearButtonMode="while-editing" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.filters}>
        {['', ...semesters].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: semester === value }}
          style={({ pressed }) => [local.filter, semester === value && local.selected, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => { setSemester(value); setExpanded(null); }}>
          <Text style={[local.filterText, semester === value && { color: colors.accent }]}>{value || t('allSemesters')}</Text>
        </Pressable>)}
      </ScrollView>
    </>}
    <Panel title={state.data ? t('gradesCount', { count: new Intl.NumberFormat(locale).format(filtered.length) }) : t('grades')}>
      <LoadState {...state} empty={!filtered.length} emptyText={t(rows.length ? 'noFilterResults' : 'noGrades')} retry={state.refresh} />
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
