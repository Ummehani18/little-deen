import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { addDays, fromDateKey, type DateKey } from '@/services/progress/date-keys';
import { getDaySummary, type ProgressSnapshot } from '@/services/progress/progress-model';
import { formatDuration, totalUsageSeconds, usageSecondsByDay } from '@/services/progress/usage-model';

type DailyReportProps = {
  progress: ProgressSnapshot;
  dateKey: DateKey;
  today: DateKey;
};

function dayLabel(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 3);
}

/** What the child did on one day, from the child's real saved activity. */
export function DailyReport({ progress, dateKey, today }: DailyReportProps) {
  const day = getDaySummary(progress, dateKey);
  const matchDone = day.learnActivities.some((activity) => activity.ref === 'match');
  const wuduDone = day.learnActivities.some((activity) => activity.ref === 'wudu');
  const wuduEver = progress.learn.wudu !== undefined;
  const completedSessions = day.dhikrSessions.filter((session) => session.completed);
  const incompleteSessions = day.dhikrSessions.filter((session) => !session.completed);
  const repetitions = day.dhikrSessions.reduce((sum, session) => sum + session.repetitions, 0);
  const ayahCount = day.surahsPractised.reduce((sum, entry) => sum + entry.ayahs.length, 0);

  const byDay = usageSecondsByDay(progress.usage);
  const usageToday = byDay[dateKey] ?? 0;
  const recentDays = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
  const maxSeconds = Math.max(60, ...recentDays.map((key) => byDay[key] ?? 0));

  return (
    <View style={styles.wrapper} testID="daily-report">
      <Section title="Learn" testID="report-learn">
        <Row
          label="Activities completed"
          value={day.learnActivities.length > 0 ? day.learnActivities.map((a) => a.title).join(', ') : 'None'}
        />
        <Row label="Objects recognised" value={matchDone ? '6 of 6' : 'None'} testID="report-objects" />
        <Row
          label="Wudu sequencing"
          value={wuduDone ? 'Completed today' : wuduEver ? 'Completed on an earlier day' : 'Not completed yet'}
          testID="report-wudu"
        />
      </Section>

      <Section title="Daily Azkar" testID="report-azkar">
        <Row label="Sessions completed" value={String(completedSessions.length)} testID="report-azkar-completed" />
        <Row label="Sessions not finished" value={String(incompleteSessions.length)} />
        <Row label="Repetitions counted" value={String(repetitions)} testID="report-azkar-repetitions" />
        {day.dhikrSessions.map((session) => (
          <ThemedText key={session.id} type="small" style={styles.detail}>
            • {session.title}:{' '}
            {session.target > 0
              ? `${session.repetitions} of ${session.target} ${session.completed ? '✓' : '(not finished)'}`
              : `${session.repetitions} ${session.repetitions === 1 ? 'time' : 'times'}`}
          </ThemedText>
        ))}
      </Section>

      <Section title="Surah Learning" testID="report-surah">
        <Row label="Surahs practised" value={String(day.surahsPractised.length)} testID="report-surahs-practised" />
        <Row label="Ayahs practised" value={String(ayahCount)} testID="report-ayahs" />
        <Row label="Surahs completed" value={String(day.surahsCompleted.length)} testID="report-surahs-completed" />
        {day.surahsPractised.map((entry) => (
          <ThemedText key={entry.surah} type="small" style={styles.detail}>
            • Surah {entry.surah}: {entry.ayahs.length} {entry.ayahs.length === 1 ? 'ayah' : 'ayahs'}
          </ThemedText>
        ))}
      </Section>

      <Section title="Time in Little Deen" testID="report-usage">
        <Row label={dateKey === today ? 'Today' : 'This day'} value={formatDuration(usageToday)} testID="report-usage-day" />
        <Row label="Total so far" value={formatDuration(totalUsageSeconds(progress.usage))} testID="report-usage-total" />
        <View style={styles.chart} accessible accessibilityLabel="Minutes in Little Deen over the last seven days">
          {recentDays.map((key) => {
            const seconds = byDay[key] ?? 0;
            return (
              <View key={key} style={styles.barColumn}>
                <View style={styles.barSpace}>
                  <View style={[styles.bar, { height: `${Math.max(4, (seconds / maxSeconds) * 100)}%` }]} />
                </View>
                <ThemedText style={styles.barLabel}>{dayLabel(key)}</ThemedText>
                <ThemedText style={styles.barValue}>{Math.round(seconds / 60)}m</ThemedText>
              </View>
            );
          })}
        </View>
        <ThemedText type="small" style={styles.note}>
          This is time spent inside Little Deen only. It does not measure the rest of the device.
        </ThemedText>
      </Section>
    </View>
  );
}

function Section({ title, testID, children }: { title: string; testID: string; children: React.ReactNode }) {
  return (
    <View style={styles.section} testID={testID}>
      <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function Row({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View style={styles.row}>
      <ThemedText style={styles.rowLabel}>{label}</ThemedText>
      <ThemedText style={styles.rowValue} testID={testID}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 12 },
  section: {
    gap: 8,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  sectionTitle: { color: Palette.brandPrimary, fontSize: 15, fontWeight: '900' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowLabel: { flexShrink: 1, color: Palette.textSecondary, fontSize: 14, lineHeight: 20 },
  rowValue: { flexShrink: 1, color: Palette.textPrimary, fontSize: 14, lineHeight: 20, fontWeight: '800', textAlign: 'right' },
  detail: { color: Palette.textSecondary, lineHeight: 19 },
  chart: { height: 110, flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 6 },
  barColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 2 },
  barSpace: { flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '60%', borderRadius: 6, backgroundColor: Palette.brandPrimary },
  barLabel: { color: Palette.textSecondary, fontSize: 10, lineHeight: 12, fontWeight: '700' },
  barValue: { color: Palette.textPrimary, fontSize: 10, lineHeight: 12, fontWeight: '800' },
  note: { color: Palette.textSecondary, lineHeight: 18 },
});
