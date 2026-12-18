import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { ReadError, ReadOnlyClient, type ReadErrorCode } from '../data/ReadOnlyClient';
import type { DataByResource, Resource } from '../data/models';
import type { CourseModule, Reader, ScheduleQuery, ServiceData } from '../data/serviceReads';
import type { CoursePage, SavedPage } from '../data/localFile';
import type { MessageKey } from '../i18n/messages';
import { isPortalUrl } from '../portal/policy';
import UniversitySession from '../session/UniversitySession';
import type { SessionStatus } from '../session/types';
import { SessionLifecycle } from '../session/SessionLifecycle';
import { resourcesToRevalidate } from '../data/freshness';
import { currentWeek, isWeekStart } from '../data/weekDates';

export type ResourceState<R extends Resource> = { data: DataByResource[R] | null; loading: boolean; error: ReadErrorCode | null; updatedAt: number | null };
type Resources = { [R in Resource]: ResourceState<R> };
function emptyResources(): Resources {
  return {
    dashboard: { data: null, loading: false, error: null, updatedAt: null },
    grades: { data: null, loading: false, error: null, updatedAt: null },
    announcements: { data: null, loading: false, error: null, updatedAt: null },
    week: { data: null, loading: false, error: null, updatedAt: null },
  };
}
type GakkoState = {
  status: SessionStatus; resources: Resources;
  load: (resource: Resource, force?: boolean) => Promise<void>;
  readService: (reader: Reader, polish: boolean, classId?: number, section?: CourseModule, schedule?: ScheduleQuery) => Promise<ServiceData>;
  signIn: () => void; signOut: () => void;
  weekStart: string; selectWeek: (value: string) => boolean;
};
const Context = createContext<GakkoState | null>(null);

/** The native session already supplies data. The web module gates each screen on a local file. */
export function withSource(resource: Resource, title: MessageKey, Screen: React.ComponentType) { return Screen; }
export function ServiceSource({ children }: PropsWithChildren<{ reader: Reader; title: string; course?: CoursePage }>) { return children; }
export function SavedSource(_props: { source: SavedPage; title: string }) { return null; }

export function GakkoProvider({ children }: PropsWithChildren) {
  const scriptSinkRef = useRef<((script: string) => void) | null>(null);
  const [channel] = useState(() => `native-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const sendScript = useCallback((script: string) => {
    if (!scriptSinkRef.current) throw new ReadError('NETWORK');
    scriptSinkRef.current(script);
  }, []);
  const clientRef = useRef<ReadOnlyClient | null>(null);
  useEffect(() => {
    const client = new ReadOnlyClient(sendScript, channel);
    clientRef.current = client;
    return () => { client.disconnect(); clientRef.current = null; };
  }, [sendScript, channel]);
  const [lifecycle] = useState(() => new SessionLifecycle());
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState<SessionStatus>('signed-out');
  const statusRef = useRef<SessionStatus>('signed-out');
  const [resources, setResources] = useState(emptyResources);
  const cache = useRef(resources);
  const epoch = useRef(0);
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<'login' | 'logout'>('login');
  const modeRef = useRef(mode);
  const [weekStart, setWeekStart] = useState(currentWeek);
  const weekRef = useRef(weekStart);

  const changeStatus = useCallback((next: SessionStatus) => {
    if (next === 'ready') return;
    if (statusRef.current !== next) {
      epoch.current++;
      clientRef.current?.disconnect(next === 'signed-out' ? 'SESSION_EXPIRED' : 'NETWORK');
      cache.current = emptyResources();
      setResources(cache.current);
    }
    statusRef.current = next;
    setStatus(next);
  }, []);

  const load = useCallback(async (resource: Resource, force = false) => {
    if (statusRef.current !== 'ready') return;
    const old = cache.current[resource];
    if (old.loading || (old.data && !force)) return;
    const generation = epoch.current;
    const requestedWeek = weekRef.current;
    cache.current = { ...cache.current, [resource]: { ...old, loading: true, error: null } };
    setResources(cache.current);
    try {
      const client = clientRef.current;
      if (!client) throw new ReadError('NETWORK');
      const data = await client.read(resource, resource === 'week' ? requestedWeek : undefined);
      if (generation !== epoch.current || statusRef.current !== 'ready' || (resource === 'week' && requestedWeek !== weekRef.current)) return;
      cache.current = { ...cache.current, [resource]: { data, loading: false, error: null, updatedAt: Date.now() } };
      setResources(cache.current);
    } catch (error) {
      if (generation !== epoch.current || (resource === 'week' && requestedWeek !== weekRef.current)) return;
      const code = error instanceof ReadError ? error.code : 'NETWORK';
      if (code === 'SESSION_EXPIRED' || code === 'AUTH_REQUIRED') {
        lifecycle.cancel(); setActive(false); changeStatus('signed-out'); return;
      }
      cache.current = { ...cache.current, [resource]: { ...old, loading: false, error: code } };
      setResources(cache.current);
    }
  }, [changeStatus, lifecycle]);

  const readService = useCallback(async (reader: Reader, polish: boolean, classId?: number, section?: CourseModule, schedule?: ScheduleQuery) => {
    if (statusRef.current !== 'ready' || !clientRef.current) throw new ReadError('AUTH_REQUIRED');
    const generation = epoch.current;
    try {
      const result = await clientRef.current.read(reader, undefined, polish, classId, section, schedule);
      if (generation !== epoch.current) throw new ReadError('AUTH_REQUIRED');
      return result;
    } catch (error) {
      if (generation === epoch.current && error instanceof ReadError && error.code === 'SESSION_EXPIRED') {
        lifecycle.cancel(); setActive(false); changeStatus('signed-out');
      }
      throw error;
    }
  }, [changeStatus, lifecycle]);

  const selectWeek = useCallback((value: string) => {
    if (!isWeekStart(value) || cache.current.week.loading) return false;
    if (weekRef.current === value) { void load('week', true); return true; }
    weekRef.current = value;
    setWeekStart(value);
    cache.current = { ...cache.current, week: { data: null, loading: false, error: null, updatedAt: null } };
    setResources(cache.current);
    void load('week', true);
    return true;
  }, [load]);

  const onMessage = useCallback((raw: string, url: string) => {
    if (!isPortalUrl(url) || new URL(url).pathname !== '/dashboard' || raw.length > 2000000) return;
    try {
      const message = JSON.parse(raw);
      if (message?.channel === channel && message.type === 'session-signed-out' && lifecycle.accepts(message.attempt) && modeRef.current === 'logout') {
        lifecycle.cancel(); setActive(false); changeStatus('signed-out'); return;
      }
      if (message?.channel === channel && message.type === 'session-logout-error' && lifecycle.accepts(message.attempt) && modeRef.current === 'logout') {
        lifecycle.cancel(); setActive(false); changeStatus('logout-error'); return;
      }
      if (message?.type === 'session-ready' && message.channel === channel && lifecycle.accepts(message.attempt, true)) {
        const client = clientRef.current;
        if (!client) return;
        client.connect();
        statusRef.current = 'ready';
        setStatus('ready');
        setVisible(false);
        return;
      }
    } catch { return; }
    clientRef.current?.receive(raw, url);
  }, [channel, lifecycle, changeStatus]);

  const onGatewayState = useCallback((next: SessionStatus, gatewayAttempt: number) => {
    if (!lifecycle.accepts(gatewayAttempt)) return;
    if (modeRef.current === 'logout') {
      if (next === 'signed-out' || next === 'error') {
        lifecycle.cancel(); setActive(false); changeStatus(next === 'error' ? 'logout-error' : 'signed-out');
      }
      return;
    }
    changeStatus(next);
  }, [lifecycle, changeStatus]);

  useEffect(() => {
    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener('change', state => {
      const returning = state === 'active' && previousState !== 'active';
      previousState = state;
      if (returning && statusRef.current === 'ready') {
        for (const resource of resourcesToRevalidate(cache.current, Date.now())) void load(resource, true);
      }
    });
    return () => { subscription.remove(); };
  }, [load]);

  useEffect(() => {
    if (status !== 'checking' && status !== 'signing-out') return;
    const timer = setTimeout(() => {
      if (status === 'signing-out') { lifecycle.cancel(); setActive(false); changeStatus('logout-error'); }
      else changeStatus('error');
    }, 25000);
    return () => clearTimeout(timer);
  }, [status, attempt, changeStatus, lifecycle]);

  const signIn = useCallback(() => {
    if (Platform.OS === 'web') return;
    changeStatus('checking');
    modeRef.current = 'login';
    setMode('login');
    setAttempt(lifecycle.begin('login'));
    setActive(true);
    setVisible(true);
  }, [changeStatus, lifecycle]);

  const signOut = useCallback(() => {
    changeStatus('signing-out');
    modeRef.current = 'logout';
    setMode('logout');
    setVisible(false);
    setAttempt(lifecycle.begin('logout'));
    setActive(true);
  }, [changeStatus, lifecycle]);

  const closeSignIn = useCallback(() => {
    lifecycle.cancel(); setActive(false); setVisible(false); changeStatus('signed-out');
  }, [changeStatus, lifecycle]);

  return (
    <Context.Provider value={{ status, resources, load, readService, signIn, signOut, weekStart, selectWeek }}>
      {children}
      {active && <UniversitySession channel={channel} visible={visible} attempt={attempt} mode={mode}
        scriptSinkRef={scriptSinkRef} onMessage={onMessage} onState={onGatewayState} onClose={closeSignIn} />}
    </Context.Provider>
  );
}

export function useGakko() {
  const value = useContext(Context);
  if (!value) throw new Error('GakkoProvider is missing');
  return value;
}

export function useResource<R extends Resource>(resource: R) {
  const { status, load, resources } = useGakko();
  useEffect(() => { if (status === 'ready') void load(resource); }, [status, load, resource]);
  const state = resources[resource];
  return { ...state, loading: state.loading || (status === 'ready' && !state.data && !state.error), refresh: () => load(resource, true) };
}
