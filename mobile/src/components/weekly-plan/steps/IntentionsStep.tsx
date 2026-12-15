import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Input, SelectModal } from '@indy-kitty/ui-primitives';
import { Plus, Link2 } from 'lucide-react-native';
import {
  useSetWeeklyIntentionsMutation,
  useCreateTaskMutation,
  type WeeklyIntent,
  type List,
} from '@indy-kitty/shared';
import { IntentionRow } from '../IntentionRow';
import { TrainingPriorityPrompt } from '../../training/TrainingPriorityPrompt';

interface IntentionsStepProps {
  intentions: WeeklyIntent[];
  allLists: List[];
  /** Week start (Monday, YYYY-MM-DD). */
  date: string;
}

const listIdOf = (list: WeeklyIntent['list']): string | undefined =>
  !list ? undefined : typeof list === 'string' ? list : list._id;

const intentTaskId = (task: WeeklyIntent['task']): string | undefined =>
  !task ? undefined : typeof task === 'string' ? task : task._id;

/** Step 2: the week's priorities — quota targets plus free one-off intents. */
export const IntentionsStep: React.FC<IntentionsStepProps> = ({ intentions, allLists, date }) => {
  const theme = useTheme();
  const [setIntentions] = useSetWeeklyIntentionsMutation();
  const [createTask] = useCreateTaskMutation();
  const [local, setLocal] = useState<WeeklyIntent[]>(intentions ?? []);
  const [newLabel, setNewLabel] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);

  useEffect(() => {
    setLocal(intentions ?? []);
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (next: WeeklyIntent[]) => {
    setLocal(next);
    const payload = next.map((i) => ({
      list: listIdOf(i.list),
      label: i.label,
      targetCount: i.targetCount,
      fromQuota: i.fromQuota,
      task: intentTaskId(i.task),
    }));
    setIntentions({ intentions: payload, date }).unwrap().catch(() => {});
  };

  const titleFor = (intent: WeeklyIntent): string => {
    const id = listIdOf(intent.list);
    if (id) {
      const populated = typeof intent.list === 'object' ? intent.list?.name : undefined;
      return populated ?? allLists.find((l) => l._id === id)?.name ?? 'List';
    }
    return intent.label ?? 'Intent';
  };

  const linkedIds = useMemo(() => new Set(local.map((i) => listIdOf(i.list)).filter(Boolean)), [local]);
  const linkableLists = useMemo(() => allLists.filter((l) => !linkedIds.has(l._id)), [allLists, linkedIds]);

  // Free-text priorities become real tasks so they're trackable and can be
  // scheduled onto days later (even if left unassigned).
  const addLabel = async () => {
    const label = newLabel.trim();
    if (!label) return;
    setNewLabel('');
    try {
      const { task } = await createTask({ title: label }).unwrap();
      persist([...local, { label, targetCount: 1, task: task._id }]);
    } catch {
      persist([...local, { label, targetCount: 1 }]);
    }
  };

  const linkList = (listId: string) => {
    const list = allLists.find((l) => l._id === listId);
    if (!list) return;
    persist([...local, { list, targetCount: list.settings?.weeklyQuota || 1 }]);
  };

  return (
    <View>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.lg }}>
        What are you aiming for this week? Set how many times: gym, a hobby, chores, a project. Adjust the targets that carried over from your weekly goals, and add anything one-off.
      </Text>

      <TrainingPriorityPrompt
        linkedListIds={linkedIds}
        onAdd={(list, times) => persist([...local, { list, targetCount: times }])}
      />

      {local.length > 0 ? (
        <View style={{ gap: theme.spacing.xs, marginBottom: theme.spacing.lg }}>
          {local.map((intent, idx) => (
            <IntentionRow
              key={intent._id ?? `${listIdOf(intent.list) ?? intent.label}-${idx}`}
              title={titleFor(intent)}
              targetCount={intent.targetCount}
              fromQuota={intent.fromQuota}
              onChangeCount={(next) =>
                persist(local.map((i, j) => (j === idx ? { ...i, targetCount: next } : i)))
              }
              onRemove={() => persist(local.filter((_, j) => j !== idx))}
            />
          ))}
        </View>
      ) : (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, fontStyle: 'italic', marginBottom: theme.spacing.lg }}>
          No priorities yet. Add a one-off below or link a list.
        </Text>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
        <View style={{ flex: 1 }}>
          <Input
            label="Add a one-off intent"
            placeholder="e.g. Call yer ma, tidy the garage…"
            value={newLabel}
            onChangeText={setNewLabel}
            onSubmitEditing={addLabel}
            returnKeyType="done"
          />
        </View>
        <Pressable
          onPress={addLabel}
          style={{
            width: 44,
            height: 44,
            borderRadius: theme.borderRadius.md,
            backgroundColor: theme.roles.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Plus size={20} color={theme.roles.textOnAccent} />
        </Pressable>
      </View>

      {linkableLists.length > 0 && (
        <Pressable
          onPress={() => setLinkOpen(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.xs,
            paddingVertical: theme.spacing.md,
            borderRadius: theme.borderRadius.md,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.colors.neutral[300],
          }}
        >
          <Link2 size={18} color={theme.roles.text} />
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
            Link a list (chores, a project…)
          </Text>
        </Pressable>
      )}

      <SelectModal
        visible={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Link a list"
        options={linkableLists.map((l) => ({ label: l.name, value: l._id }))}
        selected={[]}
        onChange={(values) => values[0] && linkList(values[0])}
      />
    </View>
  );
};
