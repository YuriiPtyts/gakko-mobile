import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useGakko } from '../state/GakkoProvider';
import type { ReadErrorCode } from '../data/ReadOnlyClient';
import type { Grade, Lesson } from '../data/models';
import { colors, fonts } from '../theme';
import { ActionButton, EmptyState } from './Controls';

export function AcademicFrame({ title, children, refreshing, onRefresh }: PropsWithChildren<{
  title: string; refreshing: boolean; onRefresh: () => void;
}>) {
  const { status, signIn, signOut } = useGakko();
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}
    refreshControl={status === 'ready' ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} /> : undefined}>
    <Text accessibilityRole="header" style={styles.pageTitle}>{title}</Text>
    {status === 'checking' || status === 'signing-out' ? <View style={styles.loading}><ActivityIndicator color={colors.accent} /><Text style={styles.muted}>{status === 'signing-out' ? 'Wylogowywanie z GAKKO…' : 'Łączenie z GAKKO…'}</Text></View>
      : status !== 'ready' ? <View style={styles.panel}>
        <EmptyState title={status === 'logout-error' ? 'Wylogowanie niepotwierdzone' : status === 'error' ? 'Nie udało się połączyć' : 'Zaloguj się do GAKKO'}
          description={status === 'logout-error' ? 'Dane usunięto z aplikacji, ale sesja uczelni może być nadal aktywna. Spróbuj ponownie po odzyskaniu połączenia.' : Platform.OS === 'web' ? 'Podgląd interfejsu. Logowanie i dane z uczelni działają w aplikacji iOS lub Android.' : 'Użyj konta PJATK, aby zobaczyć plan zajęć, oceny i ogłoszenia.'}>
          {Platform.OS !== 'web' && <ActionButton label={status === 'logout-error' ? 'Ponów wylogowanie' : 'Zaloguj przez PJATK'} onPress={status === 'logout-error' ? signOut : signIn} />}
        </EmptyState>
      </View> : children}
  </ScrollView>;
}

export function Panel({ title, action, onPress, children }: PropsWithChildren<{ title: string; action?: string; onPress?: () => void }>) {
  return <View style={styles.panel}>
    <View style={styles.panelHeader}>
      <Text accessibilityRole="header" style={styles.panelTitle}>{title}</Text>
      {action && onPress && <Pressable accessibilityRole="button" onPress={onPress} style={styles.panelAction}><Text style={styles.link}>{action}</Text><Ionicons name="chevron-forward" size={14} color={colors.accent} accessible={false} /></Pressable>}
    </View>
    <View style={styles.panelBody}>{children}</View>
  </View>;
}

export function LoadState({ loading, error, empty, emptyText, retry }: {
  loading: boolean; error: ReadErrorCode | null; empty: boolean; emptyText: string; retry: () => void;
}) {
  if (loading) return <ActivityIndicator style={styles.inlineLoading} color={colors.accent} accessibilityLabel="Ładowanie danych" />;
  if (error) return <View style={styles.error}>
    <Text accessibilityRole="alert" style={styles.muted}>{error === 'UNSUPPORTED_MARKUP' ? 'Strona uczelni zmieniła strukturę. Nie możemy bezpiecznie odczytać danych.' : error === 'PARSER_ERROR' ? 'Nie udało się przetworzyć danych z uczelni.' : error === 'TIMEOUT' ? 'Odczyt danych trwał zbyt długo. Spróbuj ponownie.' : 'Nie udało się odświeżyć danych. Sprawdź połączenie.'}</Text>
    {__DEV__ && <Text style={styles.small}>Kod diagnostyczny: {error}</Text>}
    <ActionButton secondary label="Spróbuj ponownie" onPress={retry} />
  </View>;
  if (empty) return <Text style={styles.empty}>{emptyText}</Text>;
  return null;
}

export function LessonRow({ lesson, last = false }: { lesson: Lesson; last?: boolean }) {
  return <View style={[styles.lesson, !last && styles.divider]}>
    <View style={styles.lessonText}><Text style={styles.rowTitle}>{lesson.course}</Text><Text style={styles.muted}>{lesson.details}</Text></View>
    <Text style={styles.lessonTime}>{lesson.time}</Text>
  </View>;
}

export function GradeRow({ grade, expanded = false, onPress, last = false }: { grade: Grade; expanded?: boolean; onPress?: () => void; last?: boolean }) {
  const content = <>
    <View style={styles.gradeHeading}>
      <View style={styles.lessonText}><Text style={styles.rowTitle}>{grade.course}</Text><Text style={styles.muted}>{[grade.code, grade.assessment].filter(Boolean).join(' · ')}</Text></View>
      <Text accessibilityLabel={`Ocena ${grade.grade}`} style={styles.grade}>{grade.grade || '—'}</Text>
      {onPress && <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} accessible={false} />}
    </View>
    <Text style={styles.small}>{[grade.semester, grade.date].filter(Boolean).join(' · ')}</Text>
    {expanded && <View style={styles.gradeDetails}><Text style={styles.muted}>Prowadzący: {grade.lecturer || '—'}</Text><Text style={styles.muted}>Liczba godzin: {grade.hours || '—'}</Text></View>}
  </>;
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${grade.course}, ocena ${grade.grade}`} onPress={onPress}
      style={({ pressed }) => [styles.gradeRow, !last && styles.divider, pressed && { backgroundColor: colors.pressed }]}>{content}</Pressable>
    : <View style={[styles.gradeRow, !last && styles.divider]}>{content}</View>;
}

export function UpdatedAt({ time }: { time: number | null }) {
  return time ? <Text style={styles.updated}>Odświeżono {new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' }).format(time)}</Text> : null;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: 16, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center', paddingBottom: 28 },
  pageTitle: { fontFamily: fonts.medium, fontSize: 18, color: colors.text, marginVertical: 4 },
  panel: { backgroundColor: colors.surface, borderRadius: 4, boxShadow: '0px 0px 13px rgba(82, 63, 105, 0.05)' },
  panelHeader: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 8 },
  panelTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.text, flexShrink: 1, paddingVertical: 12 },
  panelAction: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  panelBody: { paddingHorizontal: 16, paddingVertical: 4 },
  link: { fontFamily: fonts.medium, color: colors.accent, fontSize: 12 },
  loading: { padding: 32, alignItems: 'center', gap: 12 },
  inlineLoading: { padding: 24 },
  error: { paddingVertical: 16, gap: 8 },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, lineHeight: 22, paddingVertical: 20 },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: colors.muted },
  small: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, color: colors.muted },
  rowTitle: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 22, color: colors.text },
  lesson: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 16 },
  lessonText: { flex: 1, gap: 4 },
  lessonTime: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 21, color: colors.accent, maxWidth: 96, textAlign: 'right', fontVariant: ['tabular-nums'] },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  gradeRow: { paddingVertical: 16, gap: 8 },
  gradeHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grade: { fontFamily: fonts.semibold, fontSize: 20, color: colors.text, fontVariant: ['tabular-nums'] },
  gradeDetails: { gap: 4, paddingTop: 4 },
  updated: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, textAlign: 'center' },
});
