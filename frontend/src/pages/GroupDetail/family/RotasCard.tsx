import { useMemo, useState } from 'react';
import {
  nextTurn,
  rotaOrder,
  rotasOf,
  useCompleteTaskMutation,
  useGetGroupScheduleQuery,
  useUpdateTaskMutation,
  type LedgerPerson,
} from '@indy-kitty/shared';
import { Badge, Button, Card, uiStyles } from '../../../components/ui';
import { weekRange, weekStartOf } from '../../Overview/overviewModel';
import { NewRotaModal } from './NewRotaModal';
import styles from './family.module.css';

const firstName = (p: LedgerPerson, me: string) => (p._id === me ? 'You' : p.name.split(' ')[0]);

/** Chores that take turns: whose turn it is, mark it done (passes it on) or skip to the next person. */
export const RotasCard = ({ groupId, me }: { groupId: string; me: string }) => {
  const { range } = useMemo(() => weekRange(weekStartOf(new Date())), []);
  const { data } = useGetGroupScheduleQuery({ groupId, ...range });
  const [completeTask] = useCompleteTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [creating, setCreating] = useState(false);
  const rotas = rotasOf(data?.routines ?? []);

  return (
    <Card
      title="Rotas"
      action={
        <Button size="sm" onClick={() => setCreating(true)} disabled={!data?.lists.length}>
          New rota
        </Button>
      }
    >
      {rotas.length === 0 ? (
        <p className={uiStyles.muted}>No rotas yet. A rota is one chore that takes turns: when it’s done, it passes to the next person.</p>
      ) : (
        <ul className={styles.rotaList}>
          {rotas.map((task) => {
            const order = rotaOrder(task.rotation);
            const turn = order[0];
            const mine = order.some((p) => p._id === me);
            return (
              <li key={task._id} className={styles.rotaRow}>
                <span className={styles.rotaWho}>
                  <strong>{task.title}</strong>
                  <span className={styles.order}>
                    {order.map((p) => firstName(p, me)).join(' → ')}
                    {task.list && typeof task.list === 'object' ? ` · ${task.list.name}` : ''}
                  </span>
                </span>
                <span className={styles.actions}>
                  <Badge tone={turn?._id === me ? 'accent' : 'neutral'}>{turn ? `${firstName(turn, me)}${turn._id === me ? 'r' : '’s'} turn` : '—'}</Badge>
                  {mine && (
                    <Button size="sm" variant="ghost" onClick={() => completeTask({ taskId: task._id })}>
                      Done
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => updateTask({ id: task._id, data: { rotation: nextTurn(task.rotation) } })}>
                    Skip
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {creating && data && <NewRotaModal members={data.members} lists={data.lists} me={me} onClose={() => setCreating(false)} />}
    </Card>
  );
};
