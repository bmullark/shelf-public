import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { EventFormScreen } from '../../../screens/EventFormScreen';

const mockReplace = jest.fn();
const mockDispatch = jest.fn();
let mockParams: Record<string, unknown> | undefined;
const mockCreateList = jest.fn((body: unknown) => ({ unwrap: () => Promise.resolve({ list: { _id: 'new', body } }) }));
const mockCreateSubList = jest.fn((body: unknown) => ({ unwrap: () => Promise.resolve({ list: { _id: 'sub', body } }) }));
const mutation = () => [jest.fn(), { isLoading: false }];

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ replace: mockReplace, goBack: jest.fn(), navigate: jest.fn(), dispatch: mockDispatch }),
  CommonActions: { reset: (state: unknown) => ({ type: 'RESET', payload: state }) },
  useRoute: () => ({ params: mockParams }),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetEventQuery: () => ({ data: undefined }),
  useGetListsQuery: () => ({
    data: { lists: [{ _id: 'dinner', name: 'Declan’s dinner', type: 'event' }, { _id: 'move', name: 'Move house', type: 'project' }] },
  }),
  useCreateEventMutation: mutation,
  useUpdateEventMutation: mutation,
  useSetEventOccurrenceMutation: mutation,
  useCreateListMutation: () => [mockCreateList, { isLoading: false }],
  useCreateSubListMutation: () => [mockCreateSubList, { isLoading: false }],
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = undefined;
});

describe('EventFormScreen', () => {
  it('starts one-off, with Recurring a tap away', () => {
    render(<EventFormScreen />);
    expect(screen.getByText('One-off')).toBeTruthy();
    expect(screen.getByText('Starts')).toBeTruthy();
    expect(screen.queryByText(/Repeats on/)).toBeNull();
    fireEvent.press(screen.getByText('Recurring'));
    expect(screen.getByText(/Repeats on/)).toBeTruthy();
  });

  it('saves a one-off event on the calendar day it was opened from', async () => {
    mockParams = { date: '2026-12-20' };
    render(<EventFormScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Declan’s dinner, Moving day, Trip to Cork…'), 'Moving day');
    fireEvent.press(screen.getByText('Create event'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('ListDetail', { listId: 'new' }));
    expect(mockCreateList).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Moving day', type: 'event', deadline: new Date(2026, 11, 20, 19).toISOString() })
    );
  });

  it('inside an event it makes a one-off part of it, with no recurring option', async () => {
    mockParams = { listId: 'dinner' };
    render(<EventFormScreen />);
    expect(screen.queryByText('Recurring')).toBeNull();
    fireEvent.changeText(screen.getByPlaceholderText('Declan’s dinner, Moving day, Trip to Cork…'), 'Drinks after');
    fireEvent.press(screen.getByText('Create event'));
    await waitFor(() => expect(mockCreateSubList).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'dinner', name: 'Drinks after', type: 'event' })));
  });
  it('a deadline is a project due on its date', async () => {
    mockParams = { date: '2026-12-20' };
    render(<EventFormScreen />);
    fireEvent.press(screen.getByText('Deadline'));
    fireEvent.changeText(screen.getByPlaceholderText('Tax return, Thesis hand-in, Visa application…'), 'Tax return');
    fireEvent.press(screen.getByText('Create deadline'));
    await waitFor(() =>
      expect(mockCreateList).toHaveBeenCalledWith({ name: 'Tax return', description: '', type: 'project', deadline: new Date(2026, 11, 20).toISOString(), allDay: true })
    );
  });

  it('from the list wizard: named after the event, Back, no section title; saving replaces the wizard too', async () => {
    mockParams = { title: 'Garden party', description: 'Bring a chair', fromWizard: true };
    render(<EventFormScreen />);
    expect(screen.getAllByText('Garden party').length).toBeGreaterThan(0);
    expect(screen.getByText('Back')).toBeTruthy();
    expect(screen.queryByText('Cancel')).toBeNull();
    expect(screen.queryByText('Event')).toBeNull();
    fireEvent.press(screen.getByText('Create event'));
    await waitFor(() => expect(mockDispatch).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();
    const reset = mockDispatch.mock.calls[0][0]({ routes: [{ name: 'Tabs' }, { name: 'CreateListWizard' }, { name: 'EventForm' }], index: 2 });
    expect(reset.payload.routes).toEqual([{ name: 'Tabs' }, { name: 'ListDetail', params: { listId: 'new' } }]);
  });
});
