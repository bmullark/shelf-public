import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Calendar, Repeat } from 'lucide-react-native';
import type { Group, Task, User } from '@indy-kitty/shared';
import { UserAvatar } from '../UserAvatar';
import { useAppSelector } from '../../store/hooks';

const RECURRENCE_LABELS: Record<string, string> = {
  'daily': 'Daily',
  'every-other-day': 'Every other day',
  'weekly': 'Weekly',
  'bi-weekly': 'Bi-weekly',
  'monthly': 'Monthly',
  'quarterly': 'Quarterly',
  'bi-annually': 'Bi-annually',
  'annually': 'Annually',
};

const recurrenceLabel = (value: string | null | undefined): string =>
  value ? RECURRENCE_LABELS[value] || value : 'Not recurring';

const formatDate = (epoch: string | undefined) => {
  if (!epoch) return 'Not set';
  return new Date(parseInt(epoch, 10)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

/** Owner, assignees (with acceptance status), group, deadline and recurrence. */
export const TaskDetailsCard: React.FC<{ task: Task }> = ({ task }) => {
  const theme = useTheme();
  const user = useAppSelector((state) => state.auth.user);

  return (
    <View
      style={{
        padding: theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        marginBottom: theme.spacing.lg,
      }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: theme.spacing.md,
        }}
      >
        Details
      </Text>

      {/* Owner - only show if different from current user */}
      {user && (task.owner as User)._id !== user._id && (
        <View style={[styles.detailRow, { borderBottomColor: theme.roles.border }]}>
          <Text style={[styles.detailLabel, { color: theme.roles.textMuted }]}>Owner</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <UserAvatar user={task.owner as User} size="small" />
            <Text style={[styles.detailValue, { color: theme.roles.text, textAlign: 'left', flex: 0 }]}>
              {(task.owner as User).name}
            </Text>
          </View>
        </View>
      )}

      {/* Assignees - avatar row with per-assignee status pill */}
      {task.assignees && task.assignees.length > 0 && (
        <View style={[styles.detailRow, { alignItems: 'flex-start', paddingVertical: 12, borderBottomColor: theme.roles.border }]}>
          <Text style={[styles.detailLabel, { color: theme.roles.textMuted }]}>Assignees</Text>
          <View style={{ flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            {(task.assignees as User[]).map((assignee) => {
              const status = task.assigneeStatus?.[assignee._id];
              return (
                <View key={assignee._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <UserAvatar user={assignee} size="small" />
                  <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
                    {assignee.name}
                  </Text>
                  {status && status !== 'accepted' && (
                    <View
                      style={{
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 10,
                        backgroundColor:
                          status === 'declined'
                            ? theme.roles.danger + '20'
                            : theme.roles.warning + '20',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontFamily: theme.typography.fontFamily.semibold,
                          color:
                            status === 'declined' ? theme.roles.danger : theme.roles.warning,
                          textTransform: 'capitalize',
                        }}
                      >
                        {status}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Group */}
      {task.group && (
        <View style={[styles.detailRow, { borderBottomColor: theme.roles.border }]}>
          <Text style={[styles.detailLabel, { color: theme.roles.textMuted }]}>Group</Text>
          <Text style={[styles.detailValue, { color: theme.roles.text }]}>
            {(task.group as Group).name}
          </Text>
        </View>
      )}

      {/* Deadline */}
      <View style={[styles.detailRow, { borderBottomColor: theme.roles.border }]}>
        <Text style={[styles.detailLabel, { color: theme.roles.textMuted }]}>Deadline</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          <Calendar size={16} color={theme.roles.textMuted} />
          <Text style={[styles.detailValue, { color: theme.roles.text, textAlign: 'left', flex: 0 }]}>
            {formatDate(task.deadline ?? undefined)}
          </Text>
        </View>
      </View>

      {/* Recurrence */}
      {(task.recurrence || task.recurring) && (
        <View style={[styles.detailRow, { borderBottomColor: theme.roles.border }]}>
          <Text style={[styles.detailLabel, { color: theme.roles.textMuted }]}>Recurrence</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <Repeat size={16} color={theme.roles.accentText} />
            <Text style={[styles.detailValue, { color: theme.roles.text, textAlign: 'left', flex: 0 }]}>
              {recurrenceLabel(task.recurrence || task.recurring)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: {
    fontSize: 14,
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    flex: 2,
    textAlign: 'right',
  },
});
