import React, { createContext, useContext, useMemo, useReducer } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventPeople, partitionEventTasks, type EventPerson, type List, type NoteCounts, type SubListSummary, type Task } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { useAppSelector } from '../../store/hooks';
import { closedSheet, eventSheetReducer, type EventSheet } from './eventOverviewReducer';

interface EventOverviewValue {
  event: List;
  people: EventPerson[];
  me: EventPerson | null;
  /** Can edit the event, add people and shared lists. */
  isAdmin: boolean;
  sections: { lists: { task: Task; list: SubListSummary }[]; buildUp: Task[]; tasks: Task[] };
  /** Notes the viewer can read on each task. */
  noteCounts: NoteCounts;
  sheet: EventSheet;
  open: (sheet: EventSheet) => void;
  close: () => void;
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

const EventOverviewContext = createContext<EventOverviewValue | null>(null);

export const useEventOverview = (): EventOverviewValue => {
  const value = useContext(EventOverviewContext);
  if (!value) throw new Error('useEventOverview must be used inside EventOverviewProvider');
  return value;
};

/** The event, the viewer's place on it, and which sheet is open. */
export const EventOverviewProvider: React.FC<{ event: List; tasks: Task[]; noteCounts?: NoteCounts; children: React.ReactNode }> = ({
  event,
  tasks,
  noteCounts = {},
  children,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const myId = useAppSelector((s) => s.auth?.user?._id);
  const [sheet, dispatch] = useReducer(eventSheetReducer, closedSheet);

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
    sheet,
    open: (next) => dispatch({ type: 'open', sheet: next }),
    close: () => dispatch({ type: 'close' }),
    navigation,
  };

  return <EventOverviewContext.Provider value={value}>{children}</EventOverviewContext.Provider>;
};
