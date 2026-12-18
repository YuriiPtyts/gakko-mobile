import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { ReadError, type ReadErrorCode } from '../data/ReadOnlyClient';
import type { ScheduleQuery, ServiceRow } from '../data/serviceReads';
import { addDays, currentWeek, formatDay, warsawDate } from '../data/weekDates';
import { useI18n } from '../i18n/I18nProvider';
import { useGakko } from '../state/GakkoProvider';
import { useClock } from '../state/useClock';
import { colors } from '../theme';
import { AcademicFrame, LoadState, Panel, styles, UpdatedAt } from './AcademicUI';
import { ActionButton, IconButton } from './Controls';
import { Reveal } from './Motion';
import SearchField from './SearchField';

type Target = { type: 2 | 3; id: number; name: string };
type Result = { query: ScheduleQuery; rows: ServiceRow[]; error: ReadErrorCode | null; time: number | null };
const native = Platform.OS !== 'web';

export default function StudentSchedule() {
  const { t, language, locale } = useI18n();
  const { readService } = useGakko();
  const today = warsawDate(useClock());
  const [week, setWeek] = useState(() => currentWeek());
  const [picker, setPicker] = useState<string>();
  const [mode, setMode] = useState<0 | 2 | 3>(0);
  const [target, setTarget] = useState<Target>();
  const [input, setInput] = useState('');
  const [query, request] = useState<ScheduleQuery | null>(() => ({ week }));
  const [response, setResponse] = useState<Result>();
  const [expanded, expand] = useState<ServiceRow>();
  const result = response?.query === query ? response : undefined;
  const loading = !!query && !result;
  const retry = () => { if (query) request({ ...query }); };
  useEffect(() => {
    if (!query) return;
    let active = true;
    readService('studentSchedule', language === 'pl', undefined, undefined, query).then(data => {
      if (active) setResponse({ query, rows: data.rows, time: Date.now(), error: null });
    }, reason => {
      if (active) setResponse({ query, rows: [], time: null, error: reason instanceof ReadError ? reason.code : 'NETWORK' });
    });
    return () => { active = false; };
  }, [query, language, readService]);

  const changeWeek = (value: string, selected = target) => {
    setPicker(undefined); setWeek(value); expand(undefined); request({ week: value, target: selected });
  };
  const rows = result?.rows ?? [];
  const day = (date: string) => formatDay(date, locale, { day: 'numeric', month: 'short' });
  const range = (date: string) => `${day(date)} – ${formatDay(addDays(date, 6), locale, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const lookup = mode === 2 ? t('teacherQuery') : t('groupQuery');
  const term = input.trim();
  const valid = term.length >= 2 && term.length <= 100;
  const dates = [...new Set(rows.flatMap(r => r.slot ? [r.slot.date] : []))].sort();
  return <AcademicFrame title={t('studentSchedule')} refreshing={loading} onRefresh={retry}>
    {native && <View style={[styles.panel, { padding: 12, gap: 12 }]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {([0,2,3] as const).map(type => <Pressable key={type} accessibilityRole="tab" accessibilityState={{ selected: mode === type }}
          onPress={() => {
            if (mode === type) return;
            setPicker(undefined); setMode(type); setInput(''); setTarget(undefined); expand(undefined); request(type ? null : { week });
          }} style={{ flexGrow: 1, minHeight: 44, padding: 6, justifyContent: 'center', borderBottomWidth: 2, borderColor: mode === type ? colors.accent : colors.border }}>
          <Text style={[styles.muted, { textAlign: 'center', color: mode === type ? colors.accent : colors.text }]}>{t(type === 2 ? 'scheduleTeacher' : type === 3 ? 'scheduleGroup' : 'scheduleMe')}</Text>
        </Pressable>)}
      </View>
      {mode !== 0 && <>
        <SearchField label={lookup} placeholder={lookup} value={input} onChange={value => { setInput(value); setTarget(undefined); request(null); expand(undefined); }} />
        {!valid && <Text style={styles.small}>{t('searchMinimum')}</Text>}
        <ActionButton secondary disabled={!valid || loading} label={t('scheduleFind')} onPress={() => { setTarget(undefined); request({ type: mode, search: term }); }} />
        {target && <Text style={styles.rowTitle}>{target.name}</Text>}
        {query && 'search' in query && rows.map(row => <Pressable key={row.targetId} accessibilityRole="button"
          style={({ pressed }) => [styles.gradeRow, styles.divider, { minHeight: 48 }, pressed && { backgroundColor: colors.pressed }]}
          onPress={() => {
            const selected = { id: row.targetId!, name: row.title, type: mode };
            setTarget(selected); changeWeek(week, selected);
          }}>
          <Text style={styles.rowTitle}>{row.title}</Text>{!!row.details && <Text style={styles.muted}>{row.details}</Text>}
        </Pressable>)}
      </>}
    </View>}
    {native && query && 'week' in query && <View style={[styles.panel, { flexDirection: 'row', alignItems: 'center' }]}>
      <IconButton icon="chevron-back" label={t('previousWeek')} onPress={() => changeWeek(addDays(week, -7))} />
      <View style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: !!picker }} accessibilityLabel={`${t('chooseWeek')}: ${range(week)}`}
          style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => setPicker(picker ? undefined : addDays(week, -14))}>
          <Text style={styles.rowTitle}>{range(week)} <Ionicons name="calendar-outline" size={16} /></Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => changeWeek(currentWeek())}><Text style={styles.link}>{t('thisWeek')}</Text></Pressable>
      </View>
      <IconButton icon="chevron-forward" label={t('nextWeek')} onPress={() => changeWeek(addDays(week, 7))} />
    </View>}
    {picker && query && 'week' in query && <Reveal><Panel title={t('chooseWeek')}>
      <ActionButton secondary label={t('earlierWeeks')} onPress={() => setPicker(addDays(picker, -42))} />
      {Array.from({ length: 6 }, (_, index) => addDays(picker, index * 7)).map(date =>
        <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected: date === week }} onPress={() => changeWeek(date)}
          style={[styles.divider, { minHeight: 44, justifyContent: 'center' }]}>
          <Text style={date === week ? styles.link : styles.rowTitle}>{range(date)}</Text>
        </Pressable>)}
      <ActionButton secondary label={t('laterWeeks')} onPress={() => setPicker(addDays(picker, 42))} />
    </Panel></Reveal>}
    {query && <LoadState loading={loading} error={result?.error ?? null} empty={!rows.length} emptyText={t('search' in query ? 'noFilterResults' : 'scheduleEmpty')} retry={retry} />}
    {dates.map(date => <Panel key={date} title={`${date === today ? t('today') + ' · ' : ''}${formatDay(date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}`}>
      {rows.filter(r => r.slot?.date === date).sort((a,b) => a.slot!.start.localeCompare(b.slot!.start)).map((row, i) => {
        const slot = row.slot!;
        const open = expanded === row;
        return <Pressable key={i} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityHint={t('scheduleDetails')}
          onPress={() => expand(open ? undefined : row)} style={({ pressed }) => [styles.gradeRow, styles.divider, pressed && { backgroundColor: colors.pressed }]}>
          <View style={styles.gradeHeading}>
            <Text style={[styles.link, { flex: 1 }]}>{slot.start} – {slot.end}</Text>
            <Text style={styles.muted}>{slot.room}</Text><Ionicons accessible={false} name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
          </View>
          <Text style={styles.rowTitle}>{row.title}</Text>
          {!!row.details && <Text style={styles.small}>{row.details}</Text>}
          {open && <Reveal>{([['buildingLabel',slot.building],['roomLabel',slot.room],['scheduleGroup',slot.group]] as const).map(([key,value]) =>
            value ? <Text key={key} style={styles.muted}>{t(key)}: {value}</Text> : null)}</Reveal>}
        </Pressable>;
      })}
    </Panel>)}
    <UpdatedAt time={result?.time ?? null} />
  </AcademicFrame>;
}
