import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AcademicFrame, Panel, LoadState, LessonRow, UpdatedAt, styles } from '../../components/AcademicUI';
import { ActionButton } from '../../components/Controls';
import NextClass from '../../components/NextClass';
import type { FeedItem } from '../../data/models';
import { scheduleDate } from '../../data/scheduleDate';
import { useI18n } from '../../i18n/I18nProvider';
import { useResource, withSource } from '../../state/GakkoProvider';
import { useClock } from '../../state/useClock';
import { colors } from '../../theme';

function Empty({ message, schedule = false }: { message: string; schedule?: boolean }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, marginVertical: 12, borderRadius: 4, backgroundColor: colors.background }}>
    <Ionicons name={schedule ? 'warning-outline' : 'checkmark'} size={26} color={colors.muted} accessible={false} />
    <Text style={[styles.muted, { flex: 1 }]}>{message}</Text>
  </View>;
}

function FeedRows({ items, empty }: { items?: FeedItem[]; empty: string }) {
  const { t, locale } = useI18n();
  const [limit, setLimit] = useState(4);
  if (!items) return <Text style={styles.empty}>{t('missingPanel')}</Text>;
  if (!items.length) return <Empty message={empty} />;
  return <>{items.slice(0, limit).map(({ title, details, due }, index) => {
    // GAKKO sends campus wall time with no offset. Preserve the displayed hour across phone time zones.
    const date = Date.parse(`${due}Z`);
    return <View key={index} style={[styles.gradeRow, index < items.length - 1 && styles.divider]}>
      <Text selectable style={styles.rowTitle}>{title}</Text>
      {!!details && <Text selectable style={styles.muted}>{details}</Text>}
      {!!due && Number.isFinite(date) && <Text style={styles.link}>{t('dueDate', { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(date) })}</Text>}
    </View>;
  })}
  {items.length > limit && <ActionButton secondary label={t('moreRows')} onPress={() => setLimit(limit + 10)} />}</>;
}

export default withSource('dashboard', 'dashboard', DashboardScreen);
function DashboardScreen() {
  const { t, locale } = useI18n();
  const now = useClock();
  const dashboard = useResource('dashboard');
  const { data, updatedAt, refresh, loading } = dashboard;
  const [tab, setTab] = useState<'offers' | 'news'>('offers');
  const date = scheduleDate(updatedAt, now, locale);
  return <AcademicFrame title={t('dashboard')} refreshing={loading} onRefresh={refresh}>
    {data && !dashboard.error && <NextClass lessons={data.schedule} updatedAt={updatedAt} now={now} />}
    <Text style={styles.muted}>{date.label}</Text>
    <Panel title={t(date.stale ? 'loadedSchedule' : 'todaysSchedule')} action={t('timetableLink')} onPress={() => router.navigate('/timetable')}>
      <LoadState {...dashboard} empty={false} emptyText="" retry={refresh} />
      {data && !data.schedule.length && <Empty schedule message={t(date.stale ? 'noClassesOnDay' : 'noClasses')} />}
      {data?.schedule.map((lesson, i, all) => <LessonRow key={i} lesson={lesson} last={i === all.length - 1} />)}
    </Panel>
    {data && <>
      {([['marks', 'noMarks'], ['tasks', 'noTasks'], ['tests', 'noTests']] as const).map(([key, empty]) =>
        <Panel key={key} title={t(key)}><FeedRows items={data.feeds?.[key]} empty={t(empty)} /></Panel>)}
      <Panel title={t('career')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>
          {(['offers', 'news'] as const).map(key => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: tab === key }} onPress={() => setTab(key)}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 4, backgroundColor: tab === key ? colors.pressed : colors.surface }}>
            <Text style={tab === key ? styles.link : styles.muted}>{t(key)}</Text>
          </Pressable>)}
        </View>
        <FeedRows key={tab} items={data.feeds?.[tab]} empty={t('noEntries')} />
      </Panel>
      <Panel title={t('generalAnnouncements')} action={t('viewAll')} onPress={() => router.navigate('/announcements')}>
        <FeedRows items={data.feeds?.notices} empty={t('noAnnouncements')} />
      </Panel>
    </>}
    <UpdatedAt time={updatedAt} />
  </AcademicFrame>;
}
