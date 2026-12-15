import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { ProgrammeEditScreen } from '../../../../screens/ProgrammeEditScreen';

const mockGoBack = jest.fn();
const mockNavigate = jest.fn();
const mockUpdateList = jest.fn((_: unknown) => ({ unwrap: () => Promise.resolve({}) }));
const mockUpdateTask = jest.fn((_: unknown) => ({ unwrap: () => Promise.resolve({}) }));
const mockArchiveTask = jest.fn((_: unknown) => ({ unwrap: () => Promise.resolve({}) }));
let mockClientCanEdit: boolean | undefined;

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: mockNavigate }),
  useRoute: () => ({ params: { phaseId: 'p' } }),
}));
jest.mock('../../../../store/hooks', () => ({ useAppSelector: (fn: (s: unknown) => unknown) => fn({ auth: { user: { _id: 'client' } } }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetListQuery: () => ({
    data: {
      list: {
        _id: 'p',
        type: 'workout',
        name: 'Strength',
        description: '',
        owner: { _id: 'coach', name: 'Sam' },
        admins: ['coach'],
        members: ['coach', 'client'],
        assignment: { trainerClient: 'tc', clientCanEdit: mockClientCanEdit },
      },
      tasks: [
        { _id: 'a', title: 'Upper', sortOrder: 0 },
        { _id: 'b', title: 'Lower', sortOrder: 1 },
        { _id: 'c', title: 'Core', sortOrder: 2 },
      ],
    },
    isLoading: false,
  }),
  useUpdateListMutation: () => [mockUpdateList],
  useUpdateTaskMutation: () => [mockUpdateTask],
  useArchiveTaskMutation: () => [mockArchiveTask],
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockClientCanEdit = undefined;
});

describe('ProgrammeEditScreen', () => {
  it('lets a client rename, reorder and remove sessions on their copy, saved together', async () => {
    render(<ProgrammeEditScreen />);
    expect(screen.getByText(/don’t change their original/)).toBeTruthy();
    fireEvent.changeText(screen.getByDisplayValue('Strength'), 'Home strength');
    fireEvent.press(screen.getByLabelText('Move Lower up'));
    fireEvent.press(screen.getByLabelText('Remove session Core'));
    fireEvent.press(screen.getByText('Save'));
    await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
    expect(mockUpdateList).toHaveBeenCalledWith({ id: 'p', data: { name: 'Home strength' } });
    expect(mockUpdateTask).toHaveBeenCalledWith({ id: 'b', data: { sortOrder: 0 } });
    expect(mockUpdateTask).toHaveBeenCalledWith({ id: 'a', data: { sortOrder: 1 } });
    expect(mockArchiveTask).toHaveBeenCalledWith({ id: 'c' });
  });

  it('opens a session’s exercises in the builder', () => {
    render(<ProgrammeEditScreen />);
    fireEvent.press(screen.getByLabelText('Edit session Lower'));
    expect(mockNavigate).toHaveBeenCalledWith('WorkoutBuilder', { workoutDayId: 'b' });
  });

  it('shows nothing to edit once the coach locks the programme', () => {
    mockClientCanEdit = false;
    render(<ProgrammeEditScreen />);
    expect(screen.getByText(/locked this programme/)).toBeTruthy();
    expect(screen.queryByText('Save')).toBeNull();
  });
});
