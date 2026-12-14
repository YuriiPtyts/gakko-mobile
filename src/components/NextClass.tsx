import { Text } from 'react-native';
import type { Lesson } from '../data/models';
import { nextClass } from '../data/nextClass';
import { useI18n } from '../i18n/I18nProvider';
import { LessonRow, Panel, styles } from './AcademicUI';

export default function NextClass({ lessons, updatedAt, now }: { lessons: Lesson[]; updatedAt: number | null; now: number }) {
  const { t, locale } = useI18n();
  const focus = nextClass(lessons, updatedAt, now);
  if (focus.kind === 'stale' || focus.kind === 'empty') return null;
  return <Panel title={t(focus.kind === 'current' ? 'happeningNow' : 'nextClass')}>
    {focus.kind === 'next' ? <>
      <Text style={[styles.muted, { paddingTop: 12 }]}>{t('startsInMinutes', { count: new Intl.NumberFormat(locale).format(focus.startsInMinutes) })}</Text>
      <LessonRow lesson={focus.lesson} last />
    </> : focus.kind === 'current' ? focus.lessons.map((lesson, i) => <LessonRow key={i} lesson={lesson} last={i === focus.lessons.length - 1} />)
      : <Text style={styles.empty}>{t(focus.kind === 'unknown' ? 'unknownClassTimes' : 'noLaterClasses')}</Text>}
  </Panel>;
}
