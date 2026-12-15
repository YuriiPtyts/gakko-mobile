import { useEffect, useState } from 'react';
import { FlatList, Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CourseModule, ServiceRow } from '../data/serviceReads';
import { ReadError, type ReadErrorCode } from '../data/ReadOnlyClient';
import { useI18n } from '../i18n/I18nProvider';
import { ServiceSource, useGakko } from '../state/GakkoProvider';
import { colors } from '../theme';
import { LoadState, styles } from './AcademicUI';
import BrowserLink from './BrowserLink';
import { IconButton } from './Controls';
import { useMotion } from './Motion';

const modules: CourseModule[] = ['materials', 'tests'];

function useCourse(id: number, section?: CourseModule) {
  const { readService } = useGakko();
  const { language } = useI18n();
  const [attempt, setAttempt] = useState(0);
  const localMenu = Platform.OS === 'web' && !section;
  const [rows, setRows] = useState<ServiceRow[]>(() => localMenu ? modules.map(title => ({ title, details: '' })) : []);
  const [error, setError] = useState<ReadErrorCode | null>(null);
  const [loading, setLoading] = useState(!localMenu);
  useEffect(() => {
    let active = true;
    if (localMenu) return;
    readService('courseList', language === 'pl', id, section).then(data => {
      if (active) { setRows(data.rows); setLoading(false); }
    }, reason => {
      if (active) { setError(reason instanceof ReadError ? reason.code : 'NETWORK'); setLoading(false); }
    });
    return () => { active = false; };
  }, [attempt, id, language, localMenu, readService, section]);
  return { rows, loading, error, retry: () => { setError(null); setLoading(true); setAttempt(n => n + 1); } };
}

export default function EduxCourse({ course, close }: { course: ServiceRow; close: () => void }) {
  const { t } = useI18n();
  const motion = useMotion();
  const id = course.courseId!;
  const menu = useCourse(id);
  const [selected, select] = useState<CourseModule>();
  const available = modules.filter(key => menu.rows.some(row => row.title === key));
  const section = selected ?? available[0];
  const label = (key: CourseModule) => t(key === 'tests' ? 'courseTests' : 'materials');
  return <Modal visible animationType={motion ? 'slide' : 'none'} onRequestClose={close}>
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingRight: 48 }}>
        <IconButton icon="chevron-back" label={t('courseList')} onPress={close} />
        <Text accessibilityRole="header" style={[styles.pageTitle, { flex: 1, textAlign: 'center' }]}>{t('edux')}</Text>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 4 }}>
        <Text style={styles.rowTitle} numberOfLines={3}>{course.title}</Text>
        <Text style={styles.small} numberOfLines={2}>{course.details}</Text>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {available.map(key => {
          const badge = menu.rows.find(r => r.title === key)?.details;
          return <Pressable key={key} accessibilityRole="tab" aria-selected={section === key} accessibilityState={{ selected: section === key }}
            onPress={() => select(key)} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: section === key ? colors.accent : colors.border }}>
            <Text style={[styles.rowTitle, section === key && { color: colors.accent }]}>{label(key)}{badge ? ` (${badge})` : ''}</Text>
          </Pressable>;
        })}
      </View>
      {section ? <ServiceSource key={section} reader="courseList" title={label(section)} course={{ id, section }}>
        <ModuleList id={id} section={section} />
      </ServiceSource> : <View style={styles.content}><LoadState {...menu} empty emptyText={t('noModules')} /></View>}
    </SafeAreaView>
  </Modal>;
}

function ModuleList({ id, section }: { id: number; section: CourseModule }) {
  const { t } = useI18n();
  const state = useCourse(id, section);
  const [selected, select] = useState<string>();
  const folders = [...new Set(state.rows.map(row => row.folder).filter((f): f is string => !!f))];
  const folder = selected && folders.includes(selected) ? selected : folders[0];
  const rows = state.rows.filter(row => !folder || row.folder === folder);
  const tests = section === 'tests';
  return <FlatList style={styles.screen} contentContainerStyle={styles.content} data={rows} keyExtractor={(_, i) => String(i)}
    refreshing={state.loading} onRefresh={Platform.OS === 'web' ? undefined : state.retry}
    ListHeaderComponent={<View style={{ gap: 10 }}>
      {!!folders.length && <View style={[styles.panel, { padding: 8 }]}>{folders.map(name => <Pressable key={name}
        accessibilityRole="button" accessibilityState={{ selected: name === folder }} aria-selected={name === folder} onPress={() => select(name)}
        style={{ minHeight: 44, justifyContent: 'center', borderRadius: 4, paddingHorizontal: 12, backgroundColor: name === folder ? colors.accent : colors.surface }}>
        <Text style={[styles.link, name === folder && { color: colors.surface }]}>{name}</Text>
      </Pressable>)}</View>}
      {rows.some(row => row.path || row.results?.length) && <Text style={styles.small}>{t('browserSessionHint')}</Text>}
      <LoadState {...state} empty={!rows.length} emptyText={t(tests ? 'noCourseTests' : 'noMaterials')} />
    </View>}
    renderItem={({ item }) => <View style={[styles.panel, { padding: 16, gap: 10 }]}>
      <View style={styles.gradeHeading}>
        {!!item.score && <Text style={[styles.rowTitle, { backgroundColor: colors.accent, color: colors.surface, padding: 10, borderRadius: 4 }]}>{item.score}</Text>}
        <Text selectable style={[styles.rowTitle, { flex: 1 }]}>{item.title}</Text>
      </View>
      {!!item.details && <Text selectable style={styles.muted}>{item.details}</Text>}
      {item.path && <BrowserLink url={item.path} label={t('downloadFile')} />}
      {item.results?.map(result => <BrowserLink key={result.path} url={result.path} label={[t('testResult'), result.label].filter(Boolean).join(' · ')} />)}
    </View>} />;
}
