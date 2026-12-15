import React, { createContext, useContext, useMemo, useReducer } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { partitionProjectTasks, type List, type NoteCounts, type ProjectSections, type Task } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { closedSheet, projectSheetReducer, type ProjectSheet } from './projectOverviewReducer';

interface ProjectOverviewValue {
  project: List;
  tasks: Task[];
  sections: ProjectSections<Task>;
  /** Notes the viewer can read on each task. */
  noteCounts: NoteCounts;
  sheet: ProjectSheet;
  open: (sheet: ProjectSheet) => void;
  close: () => void;
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

const ProjectOverviewContext = createContext<ProjectOverviewValue | null>(null);

export const useProjectOverview = (): ProjectOverviewValue => {
  const value = useContext(ProjectOverviewContext);
  if (!value) throw new Error('useProjectOverview must be used inside ProjectOverviewProvider');
  return value;
};

/** The project, its tasks split into lists / events / standalone tasks, and which sheet is open. */
export const ProjectOverviewProvider: React.FC<{ project: List; tasks: Task[]; noteCounts?: NoteCounts; children: React.ReactNode }> = ({
  project,
  tasks,
  noteCounts = {},
  children,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [sheet, dispatch] = useReducer(projectSheetReducer, closedSheet);
  const sections = useMemo(() => partitionProjectTasks(tasks), [tasks]);

  const value: ProjectOverviewValue = {
    project,
    tasks,
    sections,
    noteCounts,
    sheet,
    open: (next) => dispatch({ type: 'open', sheet: next }),
    close: () => dispatch({ type: 'close' }),
    navigation,
  };

  return <ProjectOverviewContext.Provider value={value}>{children}</ProjectOverviewContext.Provider>;
};
