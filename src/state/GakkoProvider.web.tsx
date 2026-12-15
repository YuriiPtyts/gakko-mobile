import { createContext, useContext, useMemo, useRef, useState, type ComponentType, type PropsWithChildren } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ActionButton } from '../components/Controls';
import { isJson, localFile, type Source } from '../data/localFile';
import type { DataByResource, Resource } from '../data/models';
import type { Reader } from '../data/serviceReads';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { colors, fonts } from '../theme';

type Snapshot = { data: ReturnType<typeof localFile>; time: number };
const Context = createContext<Snapshot | null>(null);
const label = { fontFamily: fonts.regular, color: colors.muted, fontSize: 14, lineHeight: 22 };
export function GakkoProvider({ children }: PropsWithChildren) { return children; }

function FileView({ source, title, children }: PropsWithChildren<{ source: Source; title: string }>) {
  const { t, language } = useI18n();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const json = isJson(source);
  const open = async (file: File) => {
    try {
      if (file.size > 2000000) throw new Error('SIZE');
      const data = localFile(source, await file.text(), language === 'pl', document);
      setSnapshot({ data, time: file.lastModified });
    } catch { setError(true); }
  };
  if (snapshot) return <Context.Provider value={snapshot}>
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingLeft: 16 }}>
      <Text style={[label, { flex: 1 }]}>{t('localCopy')}</Text>
      <ActionButton secondary label={t('clearFile')} onPress={() => { setSnapshot(null); setError(false); }} />
    </View>{children}
  </Context.Provider>;
  return <ScrollView style={{ backgroundColor: colors.background, flex: 1 }} contentContainerStyle={{ maxWidth: 720, width: '100%', alignSelf: 'center', padding: 16, gap: 16 }}>
    <Text accessibilityRole="header" style={{ fontFamily: fonts.medium, fontSize: 18, color: colors.text }}>{title}</Text>
    <View style={{ backgroundColor: colors.surface, borderRadius: 4, padding: 20, gap: 16 }}>
      <Text style={label}>{t(json ? 'importJson' : 'importHtml')}</Text>
      <input type="file" hidden ref={input} accept={json ? '.json,application/json' : '.html,.htm,text/html'} onChange={event => {
        const file = event.target.files?.[0]; event.target.value = ''; if (file) void open(file);
      }} />
      <ActionButton label={t('openFile')} onPress={() => input.current?.click()} />
      {error && <Text accessibilityRole="alert" style={[label, { color: colors.accent }]}>{t('importError')}</Text>}
      <Text style={label}>{t('webPreview')}</Text>
    </View>
    {source === 'dashboard' && <>
      <View style={{ backgroundColor: colors.surface, borderRadius: 4 }}>
        <ActionButton secondary label={t('services')} onPress={() => router.navigate('/services')} />
        <ActionButton secondary label={t('localGuide')} onPress={() => router.push('/service/bonsai')} />
        <ActionButton secondary label={t('studentRegulations')} onPress={() => router.push('/service/regulations')} />
      </View>
      <Text style={label}>{t('installWeb')}</Text>
    </>}
  </ScrollView>;
}

export function withSource(resource: Resource, title: MessageKey, Screen: ComponentType) {
  return function FileScreen() {
    const { t } = useI18n();
    return <FileView source={resource} title={t(title)}><Screen /></FileView>;
  };
}
export function ServiceSource({ reader, title, children }: PropsWithChildren<{ reader: Reader; title: string }>) {
  return <FileView source={reader} title={title}>{children}</FileView>;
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
