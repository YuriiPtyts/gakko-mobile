import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { Reveal } from './Motion';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';
import { matchesSearch } from '../data/listSearch';
import { ReadError, type ReadErrorCode } from '../data/ReadOnlyClient';
import type { Reader, ServiceRow } from '../data/serviceReads';
import { useI18n } from '../i18n/I18nProvider';
import { useGakko } from '../state/GakkoProvider';
import { AcademicFrame, AcademicListFrame, LoadState, styles, UpdatedAt } from './AcademicUI';
import SearchField from './SearchField';
import { Classes, ClassDetail } from './AttendanceCard';
import EduxCourse from './EduxCourse';
import StudentSchedule from './StudentSchedule';

type Props = { reader: Reader; title: string };

export default function ServiceReader(props: Props) {
  const { status } = useGakko();
  if (status === 'ready' && props.reader === 'studentSchedule') return <StudentSchedule />;
  // Unmount the records and search text whenever the session is lost.
  return status === 'ready' ? <Records {...props} /> : <AcademicFrame title={props.title} refreshing={false} onRefresh={() => {}} />;
}

function Records({ reader, title }: Props) {
  const { readService } = useGakko();
  const { t, language } = useI18n();
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<ServiceRow | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ rows: ServiceRow[]; time: number | null; error: ReadErrorCode | null } | null>(null);
  const refresh = () => { setExpanded(null); setResult(null); setAttempt(n => n + 1); };
  useEffect(() => {
    let active = true;
    readService(reader, language === 'pl').then(data => {
      if (active) setResult({ rows: data.rows, time: Date.now(), error: null });
    }, error => {
      if (active) setResult({ rows: [], time: null, error: error instanceof ReadError ? error.code : 'NETWORK' });
    });
    return () => { active = false; };
  }, [attempt, language, readService, reader]);
  const rows = result?.rows ?? [];
  if (rows[0]?.attendance) return <Classes rows={rows} title={title} time={result?.time ?? null} refresh={refresh} />;
  const profile = reader === 'personalData' ? rows[0] : undefined;
  const filtered = rows.filter(row => row !== profile && matchesSearch(query, row.title, row.details));
  return <>{expanded?.courseId && <EduxCourse course={expanded} close={() => setExpanded(null)} />}
    <AcademicListFrame title={title} refreshing={!result} onRefresh={refresh} data={filtered} keyExtractor={(_, index) => String(index)}
    header={<>
      {profile && <View style={[styles.panel, { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
        {profile.portrait ? <Image accessible={false} source={{ uri: profile.portrait }} style={{ width: 76, height: 96, borderRadius: 4 }} />
          : <Ionicons accessible={false} name="person-circle-outline" size={54} color={colors.muted} />}
        <Text selectable style={[styles.pageTitle, { flex: 1 }]}>{profile.title}</Text>
      </View>}
      {((!profile && rows.length > 4) || !!query) && <SearchField value={query} onChange={setQuery} label={t('searchRecords')} placeholder={t('searchRecords')} />}
      <LoadState loading={!result} error={result?.error ?? null} empty={!filtered.length && !profile} emptyText={t(rows.length ? 'noFilterResults' : 'noEntries')} retry={refresh} />
    </>}
    renderItem={({ item }) => item.courseId ? <Pressable accessibilityRole="button" onPress={() => setExpanded(item)}
      style={({ pressed }) => [styles.panel, styles.gradeHeading, { marginTop: 8, padding: 16 }, pressed && { backgroundColor: colors.pressed }]}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.muted}>{item.details}</Text>
        {!!item.badge && <Text style={[styles.small, { alignSelf: 'flex-start', borderRadius: 4, color: colors.surface, backgroundColor: colors.accent, paddingHorizontal: 8 }]}>{item.badge}</Text>}
      </View>
      <Ionicons accessible={false} name="chevron-forward" color={colors.accent} size={18} />
    </Pressable> : profile ? <View style={[styles.panel, styles.divider, { padding: 16, gap: 4 }]}>
      <Text style={styles.small}>{item.title}</Text><Text selectable style={styles.rowTitle}>{item.details}</Text>
    </View> : (reader === 'petitionManuals' && item.details) || (item.ruleId && Platform.OS !== 'web') ? <View style={[styles.panel, { paddingHorizontal: 16, marginTop: 8 }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === item }}
        style={[styles.gradeHeading, { minHeight: 54, paddingVertical: 12 }]} onPress={() => setExpanded(current => current === item ? null : item)}>
        <Text style={[styles.rowTitle, { flex: 1 }]}>{item.title}</Text>
        <Ionicons accessible={false} name={expanded === item ? 'chevron-up' : 'chevron-down'} size={17} color={colors.accent} />
      </Pressable>
      {(item.ruleId || expanded === item) && <Reveal><Text selectable style={[styles.muted, { paddingBottom: 16 }]}>{item.details}</Text></Reveal>}
      {expanded === item && item.ruleId && <ClassDetail key={item.ruleId} classId={item.ruleId} reader="assessmentRules" />}
    </View> : <View style={[styles.panel, styles.gradeRow, { paddingHorizontal: 16, marginTop: 8 }]}>
      <Text selectable style={styles.rowTitle}>{item.title}</Text>
      {!!item.details && <Text selectable style={styles.muted}>{item.details}</Text>}
    </View>} footer={<UpdatedAt time={result?.time ?? null} />} /></>;
}
