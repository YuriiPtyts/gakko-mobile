import { useMemo, useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { AcademicListFrame, Panel, LoadState, GradeRow, UpdatedAt } from '../../components/AcademicUI';
import { useResource, withSource } from '../../state/GakkoProvider';
import { colors, fonts } from '../../theme';
import { useI18n } from '../../i18n/I18nProvider';
import { keyedRecords, matchesSearch } from '../../data/listSearch';
import SearchField from '../../components/SearchField';
import { ActionButton } from '../../components/Controls';
import { sortGrades, type GradeSort } from '../../data/gradeSort';

export default withSource('grades', 'gradeHistory', GradesScreen);
function GradesScreen() {
  const { t, locale } = useI18n();
  const state = useResource('grades');
  const [query, setQuery] = useState('');
  const [semester, setSemester] = useState('');
  const [order, setOrder] = useState<GradeSort>('portal');
  const [expanded, setExpanded] = useState<string | null>(null);
  const rows = state.data?.grades ?? [];
  const semesters = [...new Set(rows.map(g => g.semester).filter(Boolean))];
  const records = useMemo(() => keyedRecords(state.data?.grades ?? []), [state.data]);
  const filtered = sortGrades(records.filter(({ item: grade }) =>
    (!semester || grade.semester === semester) && matchesSearch(query, grade.course, grade.code, grade.lecturer)), order, locale);

  return <AcademicListFrame title={t('gradeHistory')} refreshing={state.loading} onRefresh={state.refresh}
    data={filtered} keyExtractor={row => row.key} extraData={expanded}
    renderItem={({ item: { item: grade, key }, index }) => <View style={local.row}><GradeRow grade={grade} expanded={expanded === key}
      onPress={() => setExpanded(current => current === key ? null : key)} last={index === filtered.length - 1} /></View>}
    footer={<UpdatedAt time={state.updatedAt} />} header={<>
    {state.data && <>
      <SearchField value={query} onChange={value => { setQuery(value); setExpanded(null); }} placeholder={t('gradeSearchPlaceholder')} label={t('gradeSearchLabel')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.filters}>
        {['', ...semesters].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: semester === value }}
          style={({ pressed }) => [local.filter, semester === value && local.selected, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => { setSemester(value); setExpanded(null); }}>
          <Text style={[local.filterText, semester === value && { color: colors.accent }]}>{value || t('allSemesters')}</Text>
        </Pressable>)}
      </ScrollView>
      <View style={local.sorts} accessibilityLabel={t('sortGrades')}>
        {(['portal', 'newest', 'oldest', 'course'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: order === value }}
          style={({ pressed }) => [local.filter, order === value && local.selected, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => setOrder(value)}><Text style={[local.filterText, order === value && { color: colors.accent }]}>{t(value === 'portal' ? 'portalOrder' : value === 'newest' ? 'newestFirst' : value === 'oldest' ? 'oldestFirst' : 'courseOrder')}</Text></Pressable>)}
      </View>
    </>}
    <Panel title={state.data ? t('gradesCount', { count: new Intl.NumberFormat(locale).format(filtered.length) }) : t('grades')}
      headerAction={state.data && <ActionButton secondary label={t('resetFilters')} disabled={!query && !semester} onPress={() => { setQuery(''); setSemester(''); setExpanded(null); }} />}>
      <LoadState {...state} empty={!filtered.length} emptyText={t(rows.length ? 'noFilterResults' : 'noGrades')} retry={state.refresh} />
    </Panel>
    </>} />;
}

const local = StyleSheet.create({
  filters: { gap: 8 },
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { backgroundColor: colors.surface, paddingHorizontal: 16 },
  filter: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: colors.surface, borderRadius: 4, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  selected: { borderColor: colors.accent },
  filterText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
});
