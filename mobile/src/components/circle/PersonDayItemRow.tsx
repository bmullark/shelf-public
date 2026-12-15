import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CheckCircle2, Circle, CircleDot } from 'lucide-react-native';
import type { CheerEmoji, CircleDayItem } from '@indy-kitty/shared';
import { CheerPicker } from './CheerPicker';

interface PersonDayItemRowProps {
  item: CircleDayItem;
  myCheer?: CheerEmoji;
  /** Leave out for items that can't be cheered (a shared list's). */
  onCheer?: (taskId: string, emoji: CheerEmoji) => void;
}

/** One read-only item of a friend's day or shared list. Done items can be cheered when `onCheer` is given. */
export const PersonDayItemRow: React.FC<PersonDayItemRowProps> = ({ item, myCheer, onCheer }) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const done = item.status === 'done';
  const cheerable = done && Boolean(onCheer);
  const Icon = done ? CheckCircle2 : item.status === 'in_progress' ? CircleDot : Circle;

  return (
    <View style={{ paddingVertical: theme.spacing.md, borderBottomWidth: theme.shape.borderWidth, borderBottomColor: theme.roles.border, gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
        <Icon size={20} color={done ? theme.roles.success : theme.roles.textMuted} />
        <Text
          style={{
            flex: 1,
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.text,
            textDecorationLine: done ? 'line-through' : 'none',
            opacity: done ? 0.7 : 1,
          }}
        >
          {item.title}
        </Text>
        {cheerable && (
          <Pressable accessibilityLabel={`Cheer ${item.title}`} onPress={() => setOpen((v) => !v)} hitSlop={8}>
            <Text style={{ fontSize: theme.typography.fontSize.base, opacity: myCheer ? 1 : 0.6 }}>{myCheer ?? '👏'}</Text>
          </Pressable>
        )}
      </View>
      {cheerable && open && (
        <CheerPicker
          label={`Cheer ${item.title}`}
          selected={myCheer}
          onCheer={(emoji) => {
            onCheer?.(item.task, emoji);
            setOpen(false);
          }}
        />
      )}
    </View>
  );
};
