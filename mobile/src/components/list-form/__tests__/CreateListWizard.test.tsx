import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { CreateListWizardScreen } from '../../../screens/CreateListWizardScreen';

const mockGoBack = jest.fn();
const mockReplace = jest.fn();
const mockNavigate = jest.fn();
const mockCreateList = jest.fn((body: unknown) => ({ unwrap: () => Promise.resolve({ list: { _id: 'new', body } }) }));
const mutation = () => [jest.fn(), { isLoading: false }];

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: mockNavigate, replace: mockReplace }),
  useRoute: () => ({ params: undefined }),
}));
jest.mock('../../../store/hooks', () => ({ useAppSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me' } } }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetListsQuery: () => ({
    data: { lists: [{ _id: 'dinner', name: 'Declan’s dinner', type: 'event', owner: 'me', members: [], admins: [], attendance: [] }] },
  }),
  useGetListQuery: () => ({ data: undefined }),
  useGetGroupsQuery: () => ({ data: { groups: [] } }),
  useCreateListMutation: () => [mockCreateList, { isLoading: false }],
  useUpdateListMutation: mutation,
  useCreateTaskMutation: mutation,
  useCreateWorkoutSession: () => ({ createSession: jest.fn() }),
  useGetContactsQuery: () => ({ data: { contacts: [] } }),
  useSearchItemTemplatesQuery: () => ({ data: undefined }),
}));

beforeEach(() => jest.clearAllMocks());

describe('CreateListWizard', () => {
  it('page 1 is type, name and description; types read as one list ("Workout")', () => {
    render(<CreateListWizardScreen />);
    expect(screen.getByText('Workout')).toBeTruthy();
    expect(screen.queryByText('Workouts')).toBeNull();
    expect(screen.getByText('Description')).toBeTruthy();
    expect(screen.queryByText('Deadline')).toBeNull();
  });

  it('Event goes on to the event form with the name and description', () => {
    render(<CreateListWizardScreen />);
    fireEvent.press(screen.getByText('Event'));
    fireEvent.changeText(screen.getByPlaceholderText('Declan’s dinner, Moving day, Trip to Cork…'), 'Garden party');
    fireEvent.changeText(screen.getByPlaceholderText('Optional. Shows on the list’s page.'), 'Bring a chair');
    fireEvent.press(screen.getByText('Next'));
    expect(mockNavigate).toHaveBeenCalledWith('EventForm', { title: 'Garden party', description: 'Bring a chair', fromWizard: true });
  });

  it('a type without its own wizard: Items, then When & who with the deadline, then create', async () => {
    render(<CreateListWizardScreen />);
    fireEvent.press(screen.getByText('Other'));
    fireEvent.changeText(screen.getByPlaceholderText('e.g. Groceries, Guitar, Home chores'), 'Errands');
    fireEvent.press(screen.getByText('Next'));
    fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('Deadline')).toBeTruthy();
    expect(screen.queryByText('Ends')).toBeNull();
    expect(screen.getByText("Who's it for?")).toBeTruthy();
    fireEvent.press(screen.getByText('Create list'));
    await waitFor(() => expect(mockCreateList).toHaveBeenCalledWith(expect.objectContaining({ name: 'Errands', type: 'standard' })));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('page 1 has no title or section heading; later pages are named after the list, and Back steps back', () => {
    render(<CreateListWizardScreen />);
    expect(screen.queryByText('New list')).toBeNull();
    expect(screen.queryByText('List')).toBeNull();
    expect(screen.getByText('Cancel')).toBeTruthy();
    fireEvent.press(screen.getByText('Other'));
    fireEvent.changeText(screen.getByPlaceholderText('e.g. Groceries, Guitar, Home chores'), 'Errands');
    fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('Errands')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Back'));
    expect(screen.getByText('Cancel')).toBeTruthy();
    expect(screen.getByDisplayValue('Errands')).toBeTruthy();
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('Workout: the setup choice is named after the list; Back returns to page 1', () => {
    render(<CreateListWizardScreen />);
    fireEvent.press(screen.getByText('Workout'));
    fireEvent.changeText(screen.getByPlaceholderText('e.g. Groceries, Guitar, Home chores'), 'Leg day');
    fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('Leg day')).toBeTruthy();
    expect(screen.getByText('What are you building?')).toBeTruthy();
    fireEvent.press(screen.getByText('Back'));
    expect(screen.getByDisplayValue('Leg day')).toBeTruthy();
  });
});
