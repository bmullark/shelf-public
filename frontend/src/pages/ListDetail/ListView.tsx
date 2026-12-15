import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { boardStateOf, useUpdateListMutation, type List, type NoteCounts, type Task } from '@indy-kitty/shared';
import { ListSettingsModal } from '../../components/ListSettingsModal';
import { CreateTaskWizard } from '../../components/CreateTaskWizard';
import { GuestListPanel, ConnectForm } from '../../components/GuestList';
import { ListActionsModal } from '../../components/ListActions';
import { NewSubListModal } from '../../components/SubLists';
import { cx } from '../../components/ui';
import { ListHeader } from './ListHeader';
import { AddToListModal } from './AddToListModal';
import { ListContent } from './ListContent';
import { useListLayout } from './useListLayout';
import styles from './ListDetail.module.css';

type Dialog = 'none' | 'add' | 'item' | 'list' | 'settings' | 'actions';

interface ListViewProps {
  list: List;
  tasks: Task[];
  noteCounts: NoteCounts;
  refetch: () => void;
}

const summaryOf = (tasks: Task[]) => {
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const lists = tasks.filter((t) => t.subList).length;
  const open = tasks.filter((t) => !t.subList && !t.eventSchedule && boardStateOf(t) !== 'done').length;
  return [lists ? plural(lists, 'list') : null, plural(open, 'open item')].filter(Boolean).join(' · ');
};

/** Any list that isn't an event or a workout: header with one + menu, then its content. Guest lists show their panel. */
export const ListView = ({ list, tasks, noteCounts, refetch }: ListViewProps) => {
  const [updateList] = useUpdateListMutation();
  const [dialog, setDialog] = useState<Dialog>('none');
  const navigate = useNavigate();
  const [layout, setLayout] = useListLayout(list.type);
  const isGuestList = list.type === 'guests';
  const close = () => setDialog('none');

  const saveSettings = async ({ settings, description }: { settings: Partial<List['settings']>; description: string }) => {
    await updateList({ id: list._id, data: { settings, description } }).unwrap();
    refetch();
  };

  return (
    <div className={cx(styles.container, layout === 'board' && styles.wide)}>
      <ListHeader
        list={list}
        summary={summaryOf(tasks)}
        onSettings={() => setDialog('settings')}
        onAdd={() => setDialog(isGuestList ? 'item' : 'add')}
      />

      {isGuestList ? (
        <>
          <GuestListPanel listId={list._id} defaultOpen showManageLink={false} />
          <ConnectForm listId={list._id} />
        </>
      ) : (
        <ListContent list={list} tasks={tasks} noteCounts={noteCounts} layout={layout} onLayout={setLayout} onAddItem={() => setDialog('item')} />
      )}

      <AddToListModal list={list} open={dialog === 'add'} onClose={close} onAddItem={() => setDialog('item')} onAddList={() => setDialog('list')} />
      <NewSubListModal parent={list} open={dialog === 'list'} onClose={close} />
      <ListSettingsModal
        list={list}
        isOpen={dialog === 'settings'}
        onClose={close}
        onSave={saveSettings}
        onArchiveOrDelete={list.isDefault ? undefined : () => setDialog('actions')}
      />
      <ListActionsModal list={dialog === 'actions' ? list : null} onClose={close} onDone={() => navigate('/lists')} />
      <CreateTaskWizard
        isOpen={dialog === 'item'}
        onClose={close}
        onSuccess={() => {
          close();
          refetch();
        }}
        list={list}
      />
    </div>
  );
};
