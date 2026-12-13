import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { fromDateKey, monthGrid, type DateKey } from '@/services/progress/date-keys';
import { getActiveDays, getDaySummary, type ProgressSnapshot } from '@/services/progress/progress-model';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function formatMonth(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function formatDay(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

type StreakCalendarProps = {
  progress: ProgressSnapshot;
  today: DateKey;
};

/** A month of learning days. Tap a day to see what happened on it. */
export function StreakCalendar({ progress, today }: StreakCalendarProps) {
  const start = fromDateKey(today);
  const [view, setView] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const [selected, setSelected] = useState<DateKey>(today);

  const activeDays = useMemo(() => getActiveDays(progress), [progress]);
  const weeks = useMemo(() => monthGrid(view.year, view.month), [view]);
  const isCurrentMonth = view.year === start.getFullYear() && view.month === start.getMonth();

  function shiftMonth(delta: number) {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  }

  return (
    <View style={styles.wrapper} testID="streak-calendar">
      <View style={styles.monthRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          onPress={() => shiftMonth(-1)}
          style={styles.monthButton}>
          <ThemedText style={styles.monthArrow}>‹</ThemedText>
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.monthTitle} testID="calendar-month">
          {formatMonth(view.year, view.month)}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{ disabled: isCurrentMonth }}
          disabled={isCurrentMonth}
          onPress={() => shiftMonth(1)}
          style={[styles.monthButton, isCurrentMonth && styles.monthButtonDisabled]}>
          <ThemedText style={styles.monthArrow}>›</ThemedText>
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((label, index) => (
          <ThemedText key={index} style={styles.weekday}>
            {label}
          </ThemedText>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} style={styles.weekRow}>
          {week.map((cell) => {
            const active = activeDays.has(cell.key);
            const isToday = cell.key === today;
            const isSelected = cell.key === selected;
            const day = Number(cell.key.slice(8));
            return (
              <Pressable
                key={cell.key}
                testID={`calendar-day-${cell.key}`}
                accessibilityRole="button"
                accessibilityLabel={`${formatDay(cell.key)}${active ? ', learning recorded' : ''}${isToday ? ', today' : ''}`}
                accessibilityState={{ selected: isSelected }}
                disabled={!cell.inMonth}
                onPress={() => setSelected(cell.key)}
                style={styles.cellWrap}>
                <View
                  style={[
                    styles.cell,
                    active && styles.cellActive,
                    isToday && styles.cellToday,
                    isSelected && styles.cellSelected,
                    !cell.inMonth && styles.cellOutside,
                  ]}>
                  <ThemedText style={[styles.dayText, active && styles.dayTextActive]}>
                    {cell.inMonth ? day : ''}
                  </ThemedText>
                  {active && cell.inMonth ? (
                    <ThemedText aria-hidden style={styles.mark} testID={`calendar-sprout-${cell.key}`}>
                      🌱
                    </ThemedText>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <DaySummaryCard progress={progress} dateKey={selected} />
    </View>
  );
}

function DaySummaryCard({ progress, dateKey }: { progress: ProgressSnapshot; dateKey: DateKey }) {
  const summary = getDaySummary(progress, dateKey);
  return (
    <View style={styles.summary} testID="day-summary">
      <ThemedText style={styles.summaryTitle}>{formatDay(dateKey)}</ThemedText>
      {!summary.hasActivity ? (
        <ThemedText type="small" style={styles.summaryEmpty} testID="day-summary-empty">
          No learning was recorded on this day. Every day is a fresh start.
        </ThemedText>
      ) : (
        <View style={styles.summaryBody}>
          <SummaryLine
            label="Learn activities"
            value={
              summary.learnActivities.length > 0
                ? summary.learnActivities.map((activity) => activity.title).join(', ')
                : 'None'
            }
          />
          <SummaryLine
            label="Azkar sessions completed"
            value={
              summary.completedDhikr.length > 0
                ? summary.completedDhikr.map((session) => session.title).join(', ')
                : 'None'
            }
          />
          <SummaryLine
            label="Surahs practised"
            value={
              summary.surahsPractised.length > 0
                ? summary.surahsPractised.map((entry) => `Surah ${entry.surah} (${entry.ayahs.length} ayahs)`).join(', ')
                : 'None'
            }
          />
          {summary.surahsCompleted.length > 0 ? (
            <SummaryLine
              label="Surahs completed"
              value={summary.surahsCompleted.map((activity) => activity.title).join(', ')}
            />
          ) : null}
          <SummaryLine label="Dates earned" value={String(summary.datesEarned)} />
        </View>
      )}
    </View>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <ThemedText style={styles.lineLabel}>{label}</ThemedText>
      <ThemedText style={styles.lineValue}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  monthTitle: { color: Palette.textPrimary, fontSize: 17, fontWeight: '900' },
  monthButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  monthButtonDisabled: { opacity: 0.4 },
  monthArrow: { color: Palette.brandPrimary, fontSize: 24, lineHeight: 28, fontWeight: '800' },
  weekRow: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  cellWrap: { flex: 1, padding: 2 },
  cell: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: Palette.surface,
  },
  cellOutside: { opacity: 0, backgroundColor: 'transparent' },
  cellActive: { backgroundColor: Palette.surfaceMint },
  cellToday: { borderColor: Palette.brandPrimary },
  cellSelected: { borderColor: Palette.accentBlue, backgroundColor: Palette.surfaceSky },
  dayText: { color: Palette.textPrimary, fontSize: 14, lineHeight: 17, fontWeight: '700' },
  dayTextActive: { color: Palette.brandPrimary, fontWeight: '900' },
  mark: { fontSize: 13, lineHeight: 16 },
  summary: {
    gap: 8,
    marginTop: 10,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  summaryTitle: { color: Palette.textPrimary, fontSize: 15, fontWeight: '900' },
  summaryEmpty: { color: Palette.textSecondary, lineHeight: 20 },
  summaryBody: { gap: 8 },
  line: { gap: 1 },
  lineLabel: { color: Palette.brandPrimary, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  lineValue: { color: Palette.textPrimary, fontSize: 14, lineHeight: 20 },
});
