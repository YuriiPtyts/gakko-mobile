import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ServiceRow } from '../data/serviceReads';
import { ReadError, type ReadErrorCode } from '../data/ReadOnlyClient';
import { useGakko } from '../state/GakkoProvider';
import { useI18n } from '../i18n/I18nProvider';
import { colors } from '../theme';
import { AcademicListFrame, LoadState, styles, UpdatedAt } from './AcademicUI';
import { formatDay, warsawDate } from '../data/weekDates';
import { useClock } from '../state/useClock';
import SearchField from './SearchField';
import { matchesSearch } from '../data/listSearch';
import { Reveal } from './Motion';

const ink = { present: '#087657', absent: colors.accent, excused: '#2359CB', cancelled: colors.muted, upcoming: colors.muted };
const icons = { present: 'checkmark', absent: 'close', excused: 'shield-outline', upcoming: 'time-outline' } as const;
type Entry = ServiceRow | { heading: string; count: number };

export function Classes({ rows, title, time, refresh }: { rows: ServiceRow[]; title: string; time: number | null; refresh: () => void }) {
  const { t } = useI18n();
  const today = warsawDate(useClock());
  const [query, search] = useState('');
  const [compact, setCompact] = useState(false);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [expanded, expand] = useState<ServiceRow | null>(null);
  const groups = new Map<string, ServiceRow[]>();
  for (const row of rows) {
    if (!matchesSearch(query, row.title, row.details)) continue;
    const type = row.meeting?.type || t('classesTab');
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type)!.push(row);
  }
  const entries: Entry[] = [];
  for (const [heading, items] of groups) {
    entries.push({ heading, count: items.length });
    if (!collapsed.includes(heading)) entries.push(...items);
  }
  return <AcademicListFrame<Entry> title={title} refreshing={false} onRefresh={refresh} data={entries}
    keyExtractor={(item, i) => 'heading' in item ? item.heading : `row-${item.attendance?.classId || i}`}
    header={<>
      <View style={[styles.gradeHeading, { gap: 6 }]}>
        <View style={{ flex: 1 }}><SearchField value={query} onChange={value => { search(value); setCollapsed([]); }} label={t('courseSearch')} placeholder={t('courseSearch')} /></View>
        {([false, true] as const).map(list => <Pressable key={String(list)} accessibilityRole="button" accessibilityLabel={t(list ? 'compactView' : 'cardsView')}
          accessibilityState={{ selected: list === compact }} onPress={() => setCompact(list)}
          style={{ padding: 12, borderRadius: 4, backgroundColor: list === compact ? colors.pressed : colors.surface }}>
          <Ionicons name={list ? 'list-outline' : 'grid-outline'} size={20} color={list === compact ? colors.accent : colors.muted} />
        </Pressable>)}
      </View>
      <View style={[styles.panel, { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 }]}>
        <Text style={styles.small}>{t('legend')}</Text><Text style={styles.small}><Text style={{ color: colors.accent }}>● </Text>{t('todayClasses')}</Text>
        {(['present','absent','excused','upcoming'] as const).map(k => <Text key={k} style={[styles.small, { color: ink[k] }]}><Ionicons name={icons[k]} size={14} /> {t(k)}</Text>)}
      </View>
      {!entries.length && <Text style={styles.empty}>{t('noFilterResults')}</Text>}
    </>}
    renderItem={({ item }) => 'heading' in item ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: !collapsed.includes(item.heading) }}
      onPress={() => setCollapsed(old => old.includes(item.heading) ? old.filter(k => k !== item.heading) : [...old, item.heading])}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingTop: 8 }}>
      <Text style={styles.rowTitle}>{item.heading} ({item.count})</Text><Ionicons name={collapsed.includes(item.heading) ? 'chevron-down' : 'chevron-up'} size={16} color={colors.text} />
    </Pressable> : <AttendanceCard item={item} today={today} compact={compact} expanded={expanded === item} toggle={() => expand(old => old === item ? null : item)} />}
    footer={<><Text style={styles.small}>{t('attendanceBasis')}</Text><UpdatedAt time={time} /></>} />;
}

function AttendanceCard({ item, today, compact, expanded, toggle }: { item: ServiceRow; today: string; compact: boolean; expanded: boolean; toggle: () => void }) {
  const { t, locale } = useI18n();
  const counts = item.attendance;
  const meeting = item.meeting;
  if (!counts || !meeting) return null;
  const { present, marked, total, classId } = counts;
  const rate = marked ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(present / marked) : '—';
  const date = meeting.date ? formatDay(meeting.date, locale, { weekday: 'long', month: 'numeric', day: 'numeric' }) : meeting.savedDate;
  return <View style={[styles.panel, { marginTop: 8, padding: 14, gap: 8, borderWidth: 1, borderColor: colors.border }]}>
    <View style={styles.gradeHeading}>
      <Text accessibilityRole="header" style={[styles.rowTitle, { flex: 1 }]}>{meeting.date === today && <Text style={{ color: colors.accent }}>● </Text>}{item.title}</Text>
      <Text style={styles.small}>{rate}</Text>
    </View>
    <View style={styles.gradeHeading}>
      <Text style={[styles.small, { flex: 1 }]}><Ionicons name="people-outline" size={15} /> {meeting.group}</Text>
      <Text style={[styles.small, { color: ink.present, backgroundColor: '#D6FAEB', borderRadius: 12, paddingHorizontal: 9 }]}>{meeting.type}</Text>
    </View>
    {!compact && <>
      {!!date && <Text style={[styles.muted, { fontStyle: 'italic' }]}>{date}</Text>}
      <View style={styles.gradeHeading}>
        <Text style={[styles.muted, { flex: 1 }]}><Ionicons name="time-outline" size={15} /> {meeting.time}</Text>
        {!!meeting.room && <Text style={[styles.small, { backgroundColor: colors.border, paddingHorizontal: 9, borderRadius: 12 }]}><Ionicons name="business-outline" /> {meeting.room}</Text>}
      </View>
      {total !== null && <Text style={styles.small}>{t('attendanceCounts', { marked, total })}</Text>}
    </>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 8, borderTopWidth: 1, borderColor: colors.border }}>
      {(['present', 'absent', 'excused', 'cancelled', 'upcoming'] as const).map(key => {
        const n = key === 'upcoming' ? meeting.upcoming : counts[key];
        return n || key === 'present' ? <Text key={key} style={[styles.small, { color: ink[key] }]}>{t(key)}: {n}</Text> : null;
      })}
    </View>
    {Platform.OS !== 'web' && <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${t('attendanceHistory')}: ${item.title}, ${item.details}`}
      onPress={toggle} style={({ pressed }) => [styles.gradeHeading, { minHeight: 44, backgroundColor: pressed ? colors.pressed : colors.surface }]}>
      <Text style={[styles.link, { flex: 1 }]}>{t('attendanceHistory')}</Text>
      <Ionicons accessible={false} name={expanded ? 'chevron-up' : 'chevron-down'} size={17} color={colors.accent} />
    </Pressable>}
    {expanded && <ClassDetail key={classId} classId={classId} reader="attendance" />}
  </View>;
}

export function ClassDetail({ classId, reader }: { classId: number; reader: 'attendance' | 'assessmentRules' }) {
  const { readService } = useGakko();
  const { t, language } = useI18n();
  const [attempt, retry] = useState(0);
  const [rows, setRows] = useState<ServiceRow[] | null>(null);
  const [error, setError] = useState<ReadErrorCode | null>(null);
  useEffect(() => {
    let active = true;
    readService(reader, language === 'pl', classId).then(result => {
      if (active) setRows(result.rows);
    }, reason => {
      if (active) setError(reason instanceof ReadError ? reason.code : 'NETWORK');
    });
    return () => { active = false; };
  }, [attempt, classId, language, readService, reader]);
  if (!rows?.length) return <LoadState loading={!rows && !error} error={error} empty emptyText={t('noEntries')} retry={() => { setError(null); retry(n => n + 1); }} />;
  return <Reveal>{rows.map((row, i) => <View key={i} style={[styles.gradeRow, styles.divider]}>
    <Text style={styles.small}>{row.title}</Text><Text style={styles.rowTitle}>{row.details}</Text>
  </View>)}</Reveal>;
}
