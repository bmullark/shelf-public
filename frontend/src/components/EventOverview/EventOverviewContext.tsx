import { createContext, ReactNode, useContext, useMemo, useReducer } from 'react';
import { useSelector } from 'react-redux';
import { eventPeople, partitionEventTasks, type EventPerson, type List, type NoteCounts, type SubListSummary, type Task } from '@indy-kitty/shared';
import type { RootState } from '../../app/store';
import { closedDialog, eventDialogReducer, type EventDialog } from './eventOverviewReducer';

interface EventOverviewValue {
  event: List;
  people: EventPerson[];
  me: EventPerson | null;
  /** Can edit the event, add people and shared lists. */
  isAdmin: boolean;
  sections: { lists: { task: Task; list: SubListSummary }[]; buildUp: Task[]; tasks: Task[] };
  /** Notes the viewer can read on each task. */
  noteCounts: NoteCounts;
  dialog: EventDialog;
  open: (dialog: EventDialog) => void;
  close: () => void;
}

const EventOverviewContext = createContext<EventOverviewValue | null>(null);

export const useEventOverview = (): EventOverviewValue => {
  const value = useContext(EventOverviewContext);
  if (!value) throw new Error('useEventOverview must be used inside EventOverviewProvider');
  return value;
};

/** The event, the viewer's place on it, and which dialog is open. */
export const EventOverviewProvider = ({
  event,
  tasks,
  noteCounts = {},
  children,
}: {
  event: List;
  tasks: Task[];
  noteCounts?: NoteCounts;
  children: ReactNode;
}) => {
  const myId = useSelector((state: RootState) => state.auth.user?._id);
  const [dialog, dispatch] = useReducer(eventDialogReducer, closedDialog);
  const people = useMemo(() => eventPeople(event), [event]);
  const sections = useMemo(() => partitionEventTasks(tasks), [tasks]);
  const me = people.find((p) => p.id === myId) ?? null;

  const value: EventOverviewValue = {
    event,
    people,
    me,
    isAdmin: Boolean(me?.isAdmin),
    sections,
    noteCounts,
    dialog,
    open: (next) => dispatch({ type: 'open', dialog: next }),
    close: () => dispatch({ type: 'close' }),
  };
  return <EventOverviewContext.Provider value={value}>{children}</EventOverviewContext.Provider>;
};
