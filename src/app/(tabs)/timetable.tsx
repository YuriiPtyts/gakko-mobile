import { Text } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { useResource } from '../../state/GakkoProvider';
import { scheduleDate } from '../../data/scheduleDate';

export default function TimetableScreen() {
  const state = useResource('dashboard');
  const date = scheduleDate(state.updatedAt);
  return <AcademicFrame title="Plan zajęć" refreshing={state.loading} onRefresh={state.refresh}>
    <Text style={styles.muted}>{date.label}</Text>
    <Panel title={date.stale ? 'Ostatnio pobrany plan' : 'Dzisiaj'}>
      <LoadState {...state} empty={!state.data?.schedule.length} emptyText="Brak zajęć w pobranym planie." retry={state.refresh} />
      {state.data?.schedule.map((lesson, i, all) => <LessonRow key={`${lesson.course}-${lesson.time}-${i}`} lesson={lesson} last={i === all.length - 1} />)}
    </Panel>
    <Text style={styles.small}>Źródło: plan na dziś w GAKKO. Widok tygodniowy nie jest jeszcze dostępny.</Text>
    <UpdatedAt time={state.updatedAt} />
  </AcademicFrame>;
}
