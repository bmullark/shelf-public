import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { Check, ListTodo, CalendarClock, Star } from 'lucide-react-native';
import {
  type WeeklyIntent,
  type WeeklyPlanItem,
  type WeeklyFocusList,
  type Task,
} from '@indy-kitty/shared';
import { intentionProgress } from '../intentionProgress';
import { DAYS_OF_WEEK } from '../days';

interface ReviewStepProps {
  intentions: WeeklyIntent[];
  items: WeeklyPlanItem[];
  focusLists: WeeklyFocusList[];
}

const resolveTask = (task: Task | string): Task | null => (typeof task === 'string' ? null : task);

const intentName = (intent: WeeklyIntent): string => {
  if (intent.list && typeof intent.list === 'object') return intent.list.name;
  return intent.label ?? 'Priority';
};

const focusName = (f: WeeklyFocusList): string => (typeof f.list === 'string' ? 'List' : f.list.name);

const SectionTitle: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.sm }}>
      {icon}
      <Text
        style={{
          fontSize: theme.typography.fontSize.base,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
        }}
      >
        {children}
      </Text>
    </View>
  );
};

/** Final step: a read-only overview of the week — priorities, unscheduled
 *  commitments and how the days are shaping up. */
export const ReviewStep: React.FC<ReviewStepProps> = ({ intentions, items, focusLists }) => {
  const theme = useTheme();

  const anyDayTasks = useMemo(
    () =>
      items
        .filter((item) => item.estimatedDay === null)
        .map((item) => resolveTask(item.task))
        .filter((t): t is Task => t !== null && t.state !== 'done'),
    [items]
  );

  const perDay = useMemo(
    () =>
      DAYS_OF_WEEK.map((day) => ({
        day,
        count: items.filter((item) => item.estimatedDay === day.index).length,
      })),
    [items]
  );

  const muted = { fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted } as const;

  return (
    <View style={{ gap: theme.spacing.xl }}>
      <Text style={muted}>Here&apos;s your week at a glance. Anything unscheduled stays flexible and shows up day by day.</Text>

      <View>
        <SectionTitle icon={<Star size={18} color={theme.roles.accentText} />}>Priorities</SectionTitle>
        {intentions.length === 0 ? (
          <Text style={{ ...muted, fontStyle: 'italic' }}>No priorities set.</Text>
        ) : (
          <View style={{ gap: theme.spacing.xs }}>
            {intentions.map((intent, idx) => {
              const { assigned, target, remaining } = intentionProgress(intent, items);
              return (
                <Card key={intent._id ?? idx} variant="outlined">
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                    {remaining === 0 && <Check size={16} color={theme.roles.accentText} />}
                    <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }} numberOfLines={1}>
                      {intentName(intent)}
                    </Text>
                    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                      {assigned}/{target}
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </View>

      {focusLists.length > 0 && (
        <View>
          <SectionTitle icon={<Star size={18} color={theme.roles.accentText} />}>Focus lists</SectionTitle>
          <Text style={muted}>{focusLists.map(focusName).join(' · ')}</Text>
        </View>
      )}

      {anyDayTasks.length > 0 && (
        <View>
          <SectionTitle icon={<CalendarClock size={18} color={theme.roles.accentText} />}>
            Committed, no day yet ({anyDayTasks.length})
          </SectionTitle>
          <View style={{ gap: theme.spacing.xs }}>
            {anyDayTasks.map((task) => (
              <Card key={task._id} variant="outlined">
                <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }} numberOfLines={1}>
                  {task.title}
                </Text>
              </Card>
            ))}
          </View>
        </View>
      )}

      <View>
        <SectionTitle icon={<ListTodo size={18} color={theme.roles.accentText} />}>Across the week</SectionTitle>
        <View style={{ gap: theme.spacing.xs }}>
          {perDay.map(({ day, count }) => (
            <View key={day.index} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>{day.name}</Text>
              <Text style={muted}>{count === 0 ? '—' : `${count} task${count === 1 ? '' : 's'}`}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};
