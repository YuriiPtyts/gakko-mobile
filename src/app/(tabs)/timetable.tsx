import { Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { scheduleDate } from '../../data/scheduleDate';
import { useI18n } from '../../i18n/I18nProvider';
import NextClass from '../../components/NextClass';
import BrowserLink from '../../components/BrowserLink';
import { WEEKLY_TIMETABLE_URL } from '../../data/browserLinks';
import { useClock } from '../../state/useClock';

export default function TimetableScreen() {
  const { t, locale } = useI18n();
  const now = useClock();
  const state = useResource('dashboard');
  const date = scheduleDate(state.updatedAt, now, locale);
  return <AcademicFrame title={t('timetable')} refreshing={state.loading} onRefresh={state.refresh}>
    {state.data && !state.error && <NextClass lessons={state.data.schedule} updatedAt={state.updatedAt} now={now} />}
    <Text style={styles.muted}>{date.label}</Text>
    <Panel title={t(date.stale ? 'loadedSchedule' : 'today')}>
      <LoadState {...state} empty={!state.data?.schedule.length} emptyText={t('noClasses')} retry={state.refresh} />
      {state.data?.schedule.map((lesson, i, all) => <LessonRow key={`${lesson.course}-${lesson.time}-${i}`} lesson={lesson} last={i === all.length - 1} />)}
    </Panel>
    <Panel title={t('weeklyTimetable')}>
      <Text style={[styles.muted, { paddingTop: 12 }]}>{t('weeklyTimetableHint')}</Text>
      <BrowserLink url={WEEKLY_TIMETABLE_URL} label={t('openWeeklyTimetable')} />
    </Panel>
    <Text style={styles.small}>{t('timetableScope')}</Text>
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}
