import { useMemo, useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, GradeRow, UpdatedAt } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';
import { useI18n } from '../../i18n/I18nProvider';
import { keyedRecords, matchesSearch } from '../../data/listSearch';
import SearchField from '../../components/SearchField';
import { ActionButton } from '../../components/Controls';

export default function GradesScreen() {
  const { t, locale } = useI18n();
  const state = useResource('grades');
  const [query, setQuery] = useState('');
  const [semester, setSemester] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const rows = state.data?.grades ?? [];
  const semesters = [...new Set(rows.map(g => g.semester).filter(Boolean))];
  const records = useMemo(() => keyedRecords(state.data?.grades ?? []), [state.data]);
  const filtered = records.filter(({ item: grade }) =>
    (!semester || grade.semester === semester) && matchesSearch(query, grade.course, grade.code, grade.lecturer));

  return <AcademicFrame title={t('gradeHistory')} refreshing={state.loading} onRefresh={state.refresh}>
    {state.data && <>
      <SearchField value={query} onChange={value => { setQuery(value); setExpanded(null); }} placeholder={t('gradeSearchPlaceholder')} label={t('gradeSearchLabel')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.filters}>
        {['', ...semesters].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: semester === value }}
          style={({ pressed }) => [local.filter, semester === value && local.selected, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => { setSemester(value); setExpanded(null); }}>
          <Text style={[local.filterText, semester === value && { color: colors.accent }]}>{value || t('allSemesters')}</Text>
        </Pressable>)}
      </ScrollView>
      <ActionButton secondary label={t('resetFilters')} disabled={!query && !semester} onPress={() => { setQuery(''); setSemester(''); setExpanded(null); }} />
    </>}
    <Panel title={state.data ? t('gradesCount', { count: new Intl.NumberFormat(locale).format(filtered.length) }) : t('grades')}>
      <LoadState {...state} empty={!filtered.length} emptyText={t(rows.length ? 'noFilterResults' : 'noGrades')} retry={state.refresh} />
      {filtered.map(({ item: grade, key }, i) => <GradeRow key={key} grade={grade} expanded={expanded === key}
        onPress={() => setExpanded(current => current === key ? null : key)} last={i === filtered.length - 1} />)}
    </Panel>
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}

const local = StyleSheet.create({
  filters: { gap: 8 },
  filter: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: colors.surface, borderRadius: 4, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  selected: { borderColor: colors.accent },
  filterText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
});
