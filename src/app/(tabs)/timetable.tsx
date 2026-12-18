import { useState } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { ActionButton, IconButton } from '../../components/Controls';
import NextClass from '../../components/NextClass';
import { Reveal } from '../../components/Motion';
import { useGakko, useResource, withSource } from '../../state/GakkoProvider';
import { useClock } from '../../state/useClock';
import { addDays, currentWeek, formatDay, warsawDate } from '../../data/weekDates';
import { useI18n } from '../../i18n/I18nProvider';
import { colors, fonts } from '../../theme';

export default withSource('week', 'weeklyTimetable', TimetableScreen);
function TimetableScreen() {
  const { t, locale } = useI18n();
  const { weekStart, selectWeek } = useGakko();
  const state = useResource('week');
  const now = useClock();
  const today = warsawDate(now);
  const [selected, setSelected] = useState<string | null>(null);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekLessons = state.data?.weekStart === weekStart ? state.data.lessons : null;
  const day = selected && dates.includes(selected) ? selected : dates.includes(today) ? today : weekStart;
  const moveWeek = (value: string) => { if (selectWeek(value)) setSelected(null); };
  const lessons = (weekLessons ?? []).filter(lesson => lesson.date === day)
    .sort((a, b) => a.start.localeCompare(b.start));
  const rows = lessons.map(lesson => ({ course: lesson.course, time: `${lesson.start.slice(0, 5)} – ${lesson.end.slice(0, 5)}`,
    details: [lesson.classType, lesson.remote ? t('remoteClass') : lesson.room, lesson.group].filter(Boolean).join(' · ') }));
  return <AcademicFrame title={t('weeklyTimetable')} refreshing={state.loading} onRefresh={state.refresh}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <ActionButton secondary label={t('studentSchedule')} onPress={() => router.push('/service/student-schedule')} />
      <ActionButton secondary label={t('attendance')} onPress={() => router.push('/service/classes?section=attendance')} />
    </View>
    <View style={local.weekBar}>
      {Platform.OS !== 'web' && <IconButton icon="chevron-back" label={t('previousWeek')} disabled={state.loading} onPress={() => moveWeek(addDays(weekStart, -7))} />}
      <Text style={local.range}>{formatDay(weekStart, locale, { day: 'numeric', month: 'short' })} – {formatDay(addDays(weekStart, 6), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
      {Platform.OS !== 'web' && <IconButton icon="chevron-forward" label={t('nextWeek')} disabled={state.loading} onPress={() => moveWeek(addDays(weekStart, 7))} />}
    </View>
    {Platform.OS !== 'web' && <ActionButton secondary label={t('thisWeek')} disabled={state.loading} onPress={() => { moveWeek(currentWeek(now)); setSelected(today); }} />}
    <ScrollView horizontal style={{ flexGrow: 0, flexShrink: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={local.days}>
      {dates.map(date => <Pressable key={date} accessibilityRole="button" accessibilityLabel={weekLessons ? t('dayClassesLabel', { date: formatDay(date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), count: weekLessons.filter(lesson => lesson.date === date).length }) : formatDay(date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        accessibilityState={{ selected: day === date }} onPress={() => setSelected(date)}
        style={({ pressed }) => [local.day, day === date && local.selected, pressed && { backgroundColor: colors.pressed }]}>
        <Text style={[local.weekday, day === date && { color: colors.accent }]}>{formatDay(date, locale, { weekday: 'short' })}</Text>
        <Text style={[local.date, day === date && { color: colors.accent }]}>{formatDay(date, locale, { day: 'numeric' })}{date === today ? ' ·' : ''}</Text>
        <View accessible={false} aria-hidden style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: weekLessons?.some(lesson => lesson.date === date) ? colors.accent : 'transparent' }} />
      </Pressable>)}
    </ScrollView>
    {weekLessons && <Text style={styles.small}>{t('classesThisWeek', { count: new Intl.NumberFormat(locale).format(weekLessons.length) })}</Text>}
    {day === today && state.data && !state.error && <NextClass lessons={rows} updatedAt={state.updatedAt} now={now} />}
    <Reveal key={day}><Panel title={formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' })}>
      <LoadState {...state} empty={!rows.length} emptyText={t('noClassesOnDay')} retry={state.refresh} />
      {rows.map((lesson, i) => <LessonRow key={JSON.stringify([lesson, i])} lesson={lesson} last={i === rows.length - 1} />)}
    </Panel></Reveal>
    <Text style={styles.small}>{t('attendanceSource')}</Text>
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}

const local = StyleSheet.create({
  weekBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, backgroundColor: colors.surface, borderRadius: 4 },
  range: { flex: 1, textAlign: 'center', fontFamily: fonts.medium, fontSize: 13, lineHeight: 21, color: colors.text },
  days: { gap: 6, alignItems: 'flex-start', flexGrow: 1 },
  day: { flexGrow: 1, minWidth: 44, minHeight: 64, paddingHorizontal: 4, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', gap: 4,
    borderRadius: 4, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { borderColor: colors.accent, backgroundColor: colors.pressed },
  weekday: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  date: { fontFamily: fonts.medium, fontSize: 15, color: colors.text, fontVariant: ['tabular-nums'] },
});
