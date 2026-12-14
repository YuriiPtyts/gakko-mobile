import { router } from 'expo-router';
import { Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, GradeRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { scheduleDate } from '../../data/scheduleDate';

export default function DashboardScreen() {
  const dashboard = useResource('dashboard');
  const grades = useResource('grades');
  const announcements = useResource('announcements');
  const refresh = () => { void dashboard.refresh(); void grades.refresh(); void announcements.refresh(); };
  const date = scheduleDate(dashboard.updatedAt);
  const recent = grades.data?.grades.slice(0, 3) ?? [];

  return <AcademicFrame title="Dashboard" refreshing={dashboard.loading || grades.loading || announcements.loading} onRefresh={refresh}>
    <Text style={styles.muted}>{date.label}</Text>
    <Panel title={date.stale ? 'Ostatnio pobrany plan' : 'Plan zajęć na dziś'} action="Plan" onPress={() => router.navigate('/timetable')}>
      <LoadState {...dashboard} empty={!dashboard.data?.schedule.length} emptyText="Brak zajęć w pobranym planie." retry={dashboard.refresh} />
      {dashboard.data?.schedule.map((lesson, i, all) => <LessonRow key={`${lesson.course}-${lesson.time}-${i}`} lesson={lesson} last={i === all.length - 1} />)}
    </Panel>
    <Panel title="Historia ocen" action="Wszystkie" onPress={() => router.navigate('/grades')}>
      <LoadState {...grades} empty={!recent.length} emptyText="Brak ocen w historii." retry={grades.refresh} />
      {recent.map((grade, i) => <GradeRow key={`${grade.code}-${i}`} grade={grade} last={i === recent.length - 1} />)}
    </Panel>
    <Panel title="Ogłoszenia ogólne Edux" action="Wszystkie" onPress={() => router.navigate('/announcements')}>
      <LoadState {...announcements} empty={!announcements.data?.announcements.length} emptyText="Brak ogłoszeń." retry={announcements.refresh} />
      {announcements.data?.announcements.slice(0, 2).map((item, i) => <Text key={i} style={[styles.rowTitle, { paddingVertical: 16 }]}>{item.title}</Text>)}
    </Panel>
    <UpdatedAt time={dashboard.updatedAt} />
  </AcademicFrame>;
}
