import { createContext, useContext, useMemo, useRef, useState, type ComponentType, type PropsWithChildren } from 'react';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ActionButton } from '../components/Controls';
import UniversityLogin from '../components/UniversityLogin.web';
import { isClassesPage, isJson, localFile, type Source, type SavedPage, type CoursePage } from '../data/localFile';
import { archiveHtml } from '../data/safariArchive';
import type { DataByResource, Resource } from '../data/models';
import type { Reader } from '../data/serviceReads';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { colors, fonts } from '../theme';

type Snapshot = { data: ReturnType<typeof localFile>; time: number };
const Context = createContext<Snapshot | null>(null);
const label = { fontFamily: fonts.regular, color: colors.muted, fontSize: 14, lineHeight: 22 };
export function GakkoProvider({ children }: PropsWithChildren) { return children; }

function FileView({ source, title, children, course }: PropsWithChildren<{ source: Source; title: string; course?: CoursePage }>) {
  const { t, language } = useI18n();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const json = isJson(source) && !isClassesPage(source);
  const open = async (file: File) => {
    setBusy(true);
    setError(false);
    try {
      const archive = !json && /\.webarchive$/i.test(file.name);
      if (file.size > (archive ? 20000000 : 2000000)) throw new Error('SIZE');
      const raw = archive ? archiveHtml(await file.arrayBuffer(), source, course) : await file.text();
      const data = localFile(source, raw, language === 'pl', document, course);
      setSnapshot({ data, time: file.lastModified });
    } catch { setError(true); } finally { setBusy(false); }
  };
  if (snapshot) return <Context.Provider value={snapshot}>
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingLeft: 16 }}>
      <Text style={[label, { flex: 1 }]}>{t('localCopy')} · {new Date(snapshot.time).toLocaleDateString(language)}</Text>
      <ActionButton secondary label={t('clearFile')} onPress={() => { setSnapshot(null); setError(false); }} />
    </View>{children}
  </Context.Provider>;
  return <ScrollView style={{ backgroundColor: colors.background, flex: 1 }} contentContainerStyle={{ maxWidth: 720, width: '100%', alignSelf: 'center', padding: 16, gap: 16 }}>
    <Text accessibilityRole="header" style={{ fontFamily: fonts.medium, fontSize: 18, color: colors.text }}>{title}</Text>
    {source === 'week' && <>
      <ActionButton secondary label={t('studentSchedule')} onPress={() => router.push('/service/student-schedule')} />
      <ActionButton secondary label={t('attendance')} onPress={() => router.push('/service/classes?section=attendance')} />
    </>}
    <View style={{ backgroundColor: colors.surface, borderRadius: 4, padding: 20, gap: 10 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.medium, color: colors.text, fontSize: 16 }}>{t('account')}</Text>
      <UniversityLogin source={source} course={course} />
    </View>
    <View style={{ backgroundColor: colors.surface, borderRadius: 4, padding: 20, gap: 16 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.medium, color: colors.text, fontSize: 16 }}>{t('localCopy')}</Text>
      <Text style={label}>{t(source === 'attendance' ? 'attendanceImport' : source === 'assessmentRules' ? 'rulesImport' : json ? 'importJson' : 'importHtml')}</Text>
      <input type="file" hidden ref={input} accept={json ? '.json,application/json' : '.html,.htm,.webarchive,text/html,application/x-webarchive' + (isClassesPage(source) ? ',.json,application/json' : '')} onChange={event => {
        const file = event.target.files?.[0]; event.target.value = ''; if (file) void open(file);
      }} />
      <ActionButton secondary disabled={busy} label={t(busy ? 'loadingData' : 'openFile')} onPress={() => input.current?.click()} />
      {error && <Text accessibilityRole="alert" style={[label, { color: colors.accent }]}>{t('importError')}</Text>}
      {!json && <details style={{ fontFamily: fonts.regular, fontSize: 14, color: colors.text, lineHeight: '23px' }}>
        <summary style={{ cursor: 'pointer', paddingBlock: 10, fontFamily: fonts.medium }}>{t('saveSafari')}</summary>
        <ol style={{ paddingInlineStart: 20, marginBlock: 4 }}>
          <li>{t('saveStep1', { title: source === 'attendance' ? t('classesTab') : title })}</li>
          <li>{t('saveStep2')}</li>
          <li>{t('saveStep3')}</li>
        </ol>
      </details>}
    </View>
    {source === 'dashboard' && <>
      <View style={{ backgroundColor: colors.surface, borderRadius: 4 }}>
        <ActionButton secondary label={t('services')} onPress={() => router.navigate('/services')} />
        <ActionButton secondary label={t('localGuide')} onPress={() => router.push('/service/bonsai')} />
        <ActionButton secondary label={t('studentRegulations')} onPress={() => router.push('/service/regulations')} />
      </View>
      <View style={{ backgroundColor: colors.surface, borderRadius: 4, padding: 18, gap: 8 }}>
        <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.text }}>{t('installTitle')}</Text>
        <Text style={label}>{t('installWeb')}</Text>
        <Text style={label}>{t('shareHint')}</Text>
        <a href="/share.png" target="_blank" rel="noopener noreferrer" style={{ color: colors.accent, fontFamily: fonts.medium, fontSize: 14, paddingBlock: 12 }}>{t('showQr')}</a>
      </View>
    </>}
  </ScrollView>;
}

export function withSource(resource: Resource, title: MessageKey, Screen: ComponentType) {
  return function FileScreen() {
    const { t } = useI18n();
    return <FileView source={resource} title={t(title)}><Screen /></FileView>;
  };
}
export function ServiceSource({ reader, title, children, course }: PropsWithChildren<{ reader: Reader; title: string; course?: CoursePage }>) {
  return <FileView source={reader} title={title} course={course}>{children}</FileView>;
}
export function SavedSource(props: { source: SavedPage; title: string }) {
  return <FileView {...props}><SavedRows {...props} /></FileView>;
}
function SavedRows({ source, title }: { source: SavedPage; title: string }) {
  const { t } = useI18n();
  const data = useContext(Context)?.data;
  if (data?.kind !== source || !('rows' in data)) return null;
  return <FlatList style={{ backgroundColor: colors.background }} contentContainerStyle={{ maxWidth: 720, width: '100%', alignSelf: 'center', padding: 16, gap: 12 }}
    ListHeaderComponent={<Text accessibilityRole="header" style={{ fontFamily: fonts.medium, fontSize: 18, color: colors.text }}>{title}</Text>}
    ListEmptyComponent={<Text style={label}>{t('noEntries')}</Text>} data={data.rows} keyExtractor={(_, index) => String(index)}
    renderItem={({ item }) => <View style={{ backgroundColor: colors.surface, borderRadius: 4, padding: 16, gap: 8 }}>
      <Text selectable style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.text }}>{item.title}</Text>
      <Text selectable style={label}>{item.details}</Text>
    </View>} />;
}
export function useGakko() {
  const snapshot = useContext(Context);
  const data = snapshot?.data;
  return useMemo(() => ({
    status: data ? 'ready' : 'signed-out', weekStart: data?.kind === 'week' ? data.weekStart : '',
    readService: async (reader: Reader) => {
      if (data?.kind !== reader || !('rows' in data)) throw new Error('FORMAT');
      return data;
    },
  }), [data]);
}
export function useResource<R extends Resource>(resource: R) {
  const snapshot = useContext(Context);
  if (snapshot?.data.kind !== resource) throw new Error('Mismatched snapshot');
  return { data: snapshot.data as DataByResource[R], updatedAt: snapshot.time, loading: false, error: null };
}
