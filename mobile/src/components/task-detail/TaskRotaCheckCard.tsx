import React from 'react';
import { Text, View } from 'react-native';
import { ClipboardCheck, RefreshCw } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Badge, Card } from '@indy-kitty/ui-primitives';
import { checkStatus, checkTarget, ledgerName, rotaOrder, type CheckStatus, type Task } from '@indy-kitty/shared';
import { useAppSelector } from '../../store/hooks';

const CHECK: Record<CheckStatus, { label: string; variant: 'default' | 'warning' | 'success' }> = {
  waiting: { label: 'Not done yet', variant: 'default' },
  ready: { label: 'Ready to check', variant: 'warning' },
  checked: { label: 'Checked', variant: 'success' },
};

/** A rota (whose turn, who's next) or a check (how the checked task is going). Renders nothing otherwise. */
export const TaskRotaCheckCard: React.FC<{ task: Task }> = ({ task }) => {
  const theme = useTheme();
  const me = useAppSelector((state) => state.auth.user?._id) ?? '';
  const order = task.rotation ? rotaOrder(task.rotation) : [];
  const target = checkTarget(task);
  const status = checkStatus(task);
  if (order.length < 2 && !target) return null;

  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: theme.spacing.sm };
  const muted = { color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm };
  const strong = { color: theme.roles.text, fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold };

  return (
    <Card variant="outlined" style={{ marginBottom: theme.spacing.lg, gap: theme.spacing.md }}>
      {order.length >= 2 && (
        <View style={{ gap: theme.spacing.xs }}>
          <View style={row}>
            <RefreshCw size={16} color={theme.roles.accentText} />
            <Text style={strong}>{order[0]._id === me ? 'Your turn' : `${ledgerName(order[0], me)}’s turn`}</Text>
          </View>
          <Text style={muted}>Rota: {order.map((p) => ledgerName(p, me)).join(' → ')}. Ticking it off passes it to {ledgerName(order[1], me)}.</Text>
        </View>
      )}
      {target && status && (
        <View style={{ gap: theme.spacing.xs }}>
          <View style={row}>
            <ClipboardCheck size={16} color={theme.roles.accentText} />
            <Text style={[strong, { flex: 1 }]} numberOfLines={2}>
              Checks “{target.title}”
            </Text>
            <Badge label={CHECK[status].label} variant={CHECK[status].variant} tone="soft" size="small" />
          </View>
          {target.assignees.length > 0 && <Text style={muted}>{target.assignees.map((a) => ledgerName(a, me)).join(', ')}</Text>}
        </View>
      )}
    </Card>
  );
};
