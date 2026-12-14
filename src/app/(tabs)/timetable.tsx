import { Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { scheduleDate } from '../../data/scheduleDate';
import { useI18n } from '../../i18n/I18nProvider';

export default function TimetableScreen() {
  const { t, locale } = useI18n();
  const state = useResource('dashboard');
  const date = scheduleDate(state.updatedAt, undefined, locale);
  return <AcademicFrame title={t('timetable')} refreshing={state.loading} onRefresh={state.refresh}>
    <Text style={styles.muted}>{date.label}</Text>
    <Panel title={t(date.stale ? 'loadedSchedule' : 'today')}>
      <LoadState {...state} empty={!state.data?.schedule.length} emptyText={t('noClasses')} retry={state.refresh} />
      {state.data?.schedule.map((lesson, i, all) => <LessonRow key={`${lesson.course}-${lesson.time}-${i}`} lesson={lesson} last={i === all.length - 1} />)}
    </Panel>
    <Text style={styles.small}>{t('timetableScope')}</Text>
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}
