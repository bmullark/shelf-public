import React from 'react';
import { Pressable, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { CalendarItemKind } from './chipModel';

interface EventChipProps {
  label: string;
  kind: CalendarItemKind;
  timeLabel?: string;
  onPress?: () => void;
}

export const EventChip: React.FC<EventChipProps> = ({ label, kind, timeLabel, onPress }) => {
  const theme = useTheme();

  // Event = happens-at (filled); project = due-by (dashed); task = subtle.
  const isProject = kind === 'project';
  const isTask = kind === 'task';
  const background = isTask
    ? 'transparent'
    : isProject
    ? theme.roles.surfaceHover
    : theme.roles.accent;

  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 2,
        paddingHorizontal: 4,
        borderRadius: theme.borderRadius.sm,
        backgroundColor: background,
        borderWidth: isProject || isTask ? 1 : 0,
        borderStyle: isProject ? 'dashed' : 'solid',
        borderColor: theme.roles.border,
      }}
    >
      <Text
        numberOfLines={1}
        style={{
          fontSize: 10,
          fontFamily: theme.typography.fontFamily.medium,
          color: isTask ? theme.roles.textSubtle : theme.roles.text,
        }}
      >
        {timeLabel ? `${timeLabel} ` : ''}
        {label}
      </Text>
    </Pressable>
  );
};
