import { router } from 'expo-router';
import { Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, GradeRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { scheduleDate } from '../../data/scheduleDate';
import { useI18n } from '../../i18n/I18nProvider';
import NextClass from '../../components/NextClass';
import { useClock } from '../../state/useClock';

export default function DashboardScreen() {
  const { t, locale } = useI18n();
  const now = useClock();
  const dashboard = useResource('dashboard');
  const grades = useResource('grades');
  const announcements = useResource('announcements');
  const refresh = () => { void dashboard.refresh(); void grades.refresh(); void announcements.refresh(); };
  const date = scheduleDate(dashboard.updatedAt, now, locale);
  const recent = grades.data?.grades.slice(0, 3) ?? [];

  return <AcademicFrame title={t('dashboard')} refreshing={dashboard.loading || grades.loading || announcements.loading} onRefresh={refresh}>
    {dashboard.data && !dashboard.error && <NextClass lessons={dashboard.data.schedule} updatedAt={dashboard.updatedAt} now={now} />}
    <Text style={styles.muted}>{date.label}</Text>
    <Panel title={t(date.stale ? 'loadedSchedule' : 'todaysSchedule')} action={t('timetableLink')} onPress={() => router.navigate('/timetable')}>
      <LoadState {...dashboard} empty={!dashboard.data?.schedule.length} emptyText={t('noClasses')} retry={dashboard.refresh} />
      {dashboard.data?.schedule.map((lesson, i, all) => <LessonRow key={`${lesson.course}-${lesson.time}-${i}`} lesson={lesson} last={i === all.length - 1} />)}
    </Panel>
    <Panel title={t('gradeHistory')} action={t('viewAll')} onPress={() => router.navigate('/grades')}>
      <LoadState {...grades} empty={!recent.length} emptyText={t('noGrades')} retry={grades.refresh} />
      {recent.map((grade, i) => <GradeRow key={`${grade.code}-${i}`} grade={grade} last={i === recent.length - 1} />)}
    </Panel>
    <Panel title={t('generalAnnouncements')} action={t('viewAll')} onPress={() => router.navigate('/announcements')}>
      <LoadState {...announcements} empty={!announcements.data?.announcements.length} emptyText={t('noAnnouncements')} retry={announcements.refresh} />
      {announcements.data?.announcements.slice(0, 2).map((item, i) => <Text key={i} style={[styles.rowTitle, { paddingVertical: 16 }]}>{item.title}</Text>)}
    </Panel>
    <UpdatedAt time={dashboard.updatedAt} />
  </AcademicFrame>;
}
