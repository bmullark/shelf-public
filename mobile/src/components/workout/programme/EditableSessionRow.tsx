import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { IconButton } from '@indy-kitty/ui-primitives';
import { ChevronDown, ChevronUp, Pencil, RotateCcw, Trash2 } from 'lucide-react-native';
import type { Task } from '@indy-kitty/shared';
import { SessionCard } from './SessionCard';

interface EditableSessionRowProps {
  session: Task;
  number: number;
  isFirst: boolean;
  isLast: boolean;
  removed: boolean;
  onMove: (by: -1 | 1) => void;
  onEdit: () => void;
  onRemove: () => void;
  onUndoRemove: () => void;
}

/** A session in the programme editor: move up/down, edit its exercises, remove (undoable until saved). */
export const EditableSessionRow: React.FC<EditableSessionRowProps> = ({
  session,
  number,
  isFirst,
  isLast,
  removed,
  onMove,
  onEdit,
  onRemove,
  onUndoRemove,
}) => {
  const theme = useTheme();
  const icon = (Icon: typeof Pencil, dim = false) => <Icon size={18} color={dim ? theme.roles.border : theme.roles.textMuted} />;
  const controls = removed ? (
    <IconButton onPress={onUndoRemove} accessibilityLabel={`Keep session ${session.title}`} size={36}>
      {icon(RotateCcw)}
    </IconButton>
  ) : (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View>
        <IconButton onPress={() => onMove(-1)} disabled={isFirst} accessibilityLabel={`Move ${session.title} up`} size={28}>
          {icon(ChevronUp, isFirst)}
        </IconButton>
        <IconButton onPress={() => onMove(1)} disabled={isLast} accessibilityLabel={`Move ${session.title} down`} size={28}>
          {icon(ChevronDown, isLast)}
        </IconButton>
      </View>
      <IconButton onPress={onEdit} accessibilityLabel={`Edit session ${session.title}`} size={36}>
        {icon(Pencil)}
      </IconButton>
      <IconButton onPress={onRemove} accessibilityLabel={`Remove session ${session.title}`} size={36}>
        {icon(Trash2)}
      </IconButton>
    </View>
  );
  return <SessionCard session={session} number={number} removed={removed} onPress={removed ? undefined : onEdit} right={controls} />;
};
