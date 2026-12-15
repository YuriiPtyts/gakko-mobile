import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ServiceRow } from '../data/serviceReads';
import { ReadError, type ReadErrorCode } from '../data/ReadOnlyClient';
import { useGakko } from '../state/GakkoProvider';
import { useI18n } from '../i18n/I18nProvider';
import { colors } from '../theme';
import { LoadState, styles } from './AcademicUI';
import { Reveal } from './Motion';

export default function AttendanceCard({ item, expanded, toggle }: { item: ServiceRow; expanded: boolean; toggle: () => void }) {
  const { t, locale } = useI18n();
  const counts = item.attendance;
  if (!counts) return null;
  const { present, marked, total, classId } = counts;
  const rate = marked ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(present / marked) : '—';
  return <View style={[styles.panel, { marginTop: 12, padding: 16, gap: 12 }]}>
    <View style={styles.gradeHeading}>
      <View style={{ flex: 1 }}><Text accessibilityRole="header" style={styles.rowTitle}>{item.title}</Text><Text style={styles.small}>{item.details}</Text></View>
      <Text style={styles.grade}>{rate}</Text>
    </View>
    <Text style={styles.small}>{t('attendanceCounts', { marked, total })}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {(['present', 'absent', 'excused', 'cancelled'] as const).map(key => <View key={key} style={{ flexBasis: '45%', flexGrow: 1 }}>
        <Text style={styles.small}>{t(key)}</Text>
        <Text style={[styles.rowTitle, key === 'absent' && counts.absent > 0 && { color: colors.accent }]}>{counts[key]}</Text>
      </View>)}
    </View>
    {Platform.OS !== 'web' && <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${t('attendanceHistory')}: ${item.title}, ${item.details}`}
      onPress={toggle} style={({ pressed }) => [styles.gradeHeading, { minHeight: 44, backgroundColor: pressed ? colors.pressed : colors.surface }]}>
      <Text style={[styles.link, { flex: 1 }]}>{t('attendanceHistory')}</Text>
      <Ionicons accessible={false} name={expanded ? 'chevron-up' : 'chevron-down'} size={17} color={colors.accent} />
    </Pressable>}
    {expanded && <History key={classId} classId={classId} />}
  </View>;
}

function History({ classId }: { classId: number }) {
  const { readService } = useGakko();
  const { t, language } = useI18n();
  const [attempt, retry] = useState(0);
  const [rows, setRows] = useState<ServiceRow[] | null>(null);
  const [error, setError] = useState<ReadErrorCode | null>(null);
  useEffect(() => {
    let active = true;
    readService('attendance', language === 'pl', classId).then(result => {
      if (active) setRows(result.rows);
    }, reason => {
      if (active) setError(reason instanceof ReadError ? reason.code : 'NETWORK');
    });
    return () => { active = false; };
  }, [attempt, classId, language, readService]);
  if (!rows?.length) return <LoadState loading={!rows && !error} error={error} empty emptyText={t('noEntries')} retry={() => { setError(null); retry(n => n + 1); }} />;
  return <Reveal>{rows.map((row, i) => <View key={i} style={[styles.gradeRow, styles.divider]}>
    <Text style={styles.small}>{row.title}</Text><Text style={styles.rowTitle}>{row.details}</Text>
  </View>)}</Reveal>;
}
