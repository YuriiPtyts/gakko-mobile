import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import type { PropsWithChildren, ReactNode } from 'react';
import { useGakko } from '../state/GakkoProvider';
import type { ReadErrorCode } from '../data/ReadOnlyClient';
import type { Grade, Lesson } from '../data/models';
import { colors, fonts } from '../theme';
import { ActionButton, EmptyState } from './Controls';
import { Reveal } from './Motion';
import { useI18n } from '../i18n/I18nProvider';
import { formatUpdatedTime } from '../data/freshness';

export function AcademicFrame({ title, children, refreshing, onRefresh }: PropsWithChildren<{
  title: string; refreshing: boolean; onRefresh: () => void;
}>) {
  const { status, signIn, signOut } = useGakko();
  const { t } = useI18n();
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
    refreshControl={status === 'ready' && Platform.OS !== 'web' ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} /> : undefined}>
    <AcademicHeading title={title} refreshing={refreshing} onRefresh={onRefresh} />
    {status === 'checking' || status === 'signing-out' ? <View style={styles.loading}><ActivityIndicator color={colors.accent} /><Text style={styles.muted}>{t(status === 'signing-out' ? 'signingOut' : 'connecting')}</Text></View>
      : status !== 'ready' ? <View style={styles.panel}>
        <EmptyState title={t(status === 'logout-error' ? 'logoutUnconfirmed' : status === 'error' ? 'connectionFailed' : 'signInTitle')}
          description={t(status === 'logout-error' ? 'logoutWarning' : Platform.OS === 'web' ? 'webPreview' : 'signInHint')}>
          {Platform.OS !== 'web' && <ActionButton label={t(status === 'logout-error' ? 'retrySignOut' : 'signIn')} onPress={status === 'logout-error' ? signOut : signIn} />}
        </EmptyState>
      </View> : children}
  </ScrollView>;
}

function AcademicHeading({ title, refreshing, onRefresh }: { title: string; refreshing: boolean; onRefresh: () => void }) {
  const { status } = useGakko();
  const { t } = useI18n();
  return <View style={styles.pageHeader}>
    <Text accessibilityRole="header" style={styles.pageTitle}>{title}</Text>
    {status === 'ready' && Platform.OS !== 'web' && <ActionButton secondary label={t(refreshing ? 'refreshing' : 'refresh')} disabled={refreshing} onPress={onRefresh} />}
  </View>;
}

/** A single virtualized scroller, not a FlatList nested inside AcademicFrame's ScrollView. */
export function AcademicListFrame<T>({ title, refreshing, onRefresh, data, renderItem, keyExtractor, header, footer, extraData }: {
  title: string; refreshing: boolean; onRefresh: () => void; data: T[];
  renderItem: ListRenderItem<T>; keyExtractor: (item: T, index: number) => string; header: ReactNode; footer: ReactNode; extraData?: unknown;
}) {
  const { status } = useGakko();
  if (status !== 'ready') return <AcademicFrame title={title} refreshing={refreshing} onRefresh={onRefresh} />;
  return <FlatList style={styles.screen} contentContainerStyle={[styles.content, { gap: 0 }]} data={data} renderItem={renderItem}
    keyExtractor={keyExtractor} extraData={extraData} keyboardShouldPersistTaps="handled" initialNumToRender={12} maxToRenderPerBatch={12} windowSize={7}
    removeClippedSubviews={false} refreshing={refreshing} onRefresh={Platform.OS === 'web' ? undefined : onRefresh}
    ListHeaderComponent={<View style={{ gap: 16 }}><AcademicHeading title={title} refreshing={refreshing} onRefresh={onRefresh} />{header}</View>}
    ListFooterComponent={<View style={{ paddingTop: 16 }}>{footer}</View>} />;
}

export function Panel({ title, action, onPress, headerAction, children }: PropsWithChildren<{ title: string; action?: string; onPress?: () => void; headerAction?: ReactNode }>) {
  return <View style={styles.panel}>
    <View style={styles.panelHeader}>
      <Text accessibilityRole="header" style={styles.panelTitle}>{title}</Text>
      {action && onPress && <Pressable accessibilityRole="button" onPress={onPress} style={styles.panelAction}><Text style={styles.link}>{action}</Text><Ionicons name="chevron-forward" size={14} color={colors.accent} accessible={false} /></Pressable>}
      {headerAction}
    </View>
    <View style={styles.panelBody}>{children}</View>
  </View>;
}

export function LoadState({ loading, error, empty, emptyText, retry, updatedAt }: {
  loading: boolean; error: ReadErrorCode | null; empty: boolean; emptyText: string; retry: () => void; updatedAt?: number | null;
}) {
  const { t } = useI18n();
  if (loading) return <ActivityIndicator style={styles.inlineLoading} color={colors.accent} accessibilityLabel={t('loadingData')} />;
  if (error) return <View style={styles.error}>
    <Text accessibilityRole="alert" style={styles.muted}>{t(error === 'UNSUPPORTED_MARKUP' ? 'markupError' : error === 'PARSER_ERROR' ? 'parserError' : error === 'TIMEOUT' ? 'timeoutError' : 'networkError')}</Text>
    {updatedAt != null && <Text style={styles.muted}>{t('cachedDataWarning')}</Text>}
    {__DEV__ && <Text style={styles.small}>{t('diagnosticCode', { code: error })}</Text>}
    <ActionButton secondary label={t('retry')} onPress={retry} />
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
  const { t } = useI18n();
  const content = <>
    <View style={styles.gradeHeading}>
      <View style={styles.lessonText}><Text style={styles.rowTitle}>{grade.course}</Text><Text style={styles.muted}>{[grade.code, grade.assessment].filter(Boolean).join(' · ')}</Text></View>
      <Text accessibilityLabel={t('gradeValue', { grade: grade.grade })} style={styles.grade}>{grade.grade || '—'}</Text>
      {onPress && <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} accessible={false} />}
    </View>
    <Text style={styles.small}>{[grade.semester, grade.date].filter(Boolean).join(' · ')}</Text>
    {expanded && <Reveal><View style={styles.gradeDetails}><Text style={styles.muted}>{t('lecturerValue', { value: grade.lecturer || '—' })}</Text><Text style={styles.muted}>{t('hoursValue', { value: grade.hours || '—' })}</Text></View></Reveal>}
  </>;
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={t('gradeRowLabel', { course: grade.course, grade: grade.grade })} onPress={onPress}
      style={({ pressed }) => [styles.gradeRow, !last && styles.divider, pressed && { backgroundColor: colors.pressed }]}>{content}</Pressable>
    : <View style={[styles.gradeRow, !last && styles.divider]}>{content}</View>;
}

export function UpdatedAt({ time }: { time: number | null }) {
  const { t, locale } = useI18n();
  return time !== null && Platform.OS !== 'web' ? <Text style={styles.updated}>{t('updatedAt', { time: formatUpdatedTime(time, locale) })}</Text> : null;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: 16, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center', paddingBottom: 28 },
  pageHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pageTitle: { fontFamily: fonts.medium, fontSize: 18, color: colors.text, marginVertical: 4, flexShrink: 1 },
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
