import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SubListsSection } from '../SubListsSection';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('@indy-kitty/shared', () => {
  const mutation = () => [jest.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }];
  return {
    ...jest.requireActual('@indy-kitty/shared'),
    useCreateTaskMutation: mutation,
    useUpdateTaskMutation: mutation,
    useCompleteTaskMutation: mutation,
    useGetListQuery: () => ({ isLoading: false, data: { tasks: [{ _id: 'm1', title: 'Milk', state: 'todo' }] } }),
  };
});

const lists = [
  { task: { _id: 't1' }, list: { _id: 'shop', name: 'Groceries', type: 'shopping' as const, done: 0, total: 1 } },
  { task: { _id: 't2', isPrivate: true }, list: { _id: 'mine', name: 'My bits', done: 0, total: 0 } },
];

beforeEach(() => mockNavigate.mockClear());

describe('SubListsSection', () => {
  it('shows each list collapsed with its progress; tapping one shows its items', () => {
    render(<SubListsSection lists={lists} />);
    expect(screen.getByText('Lists (2)')).toBeTruthy();
    expect(screen.getByText('Empty')).toBeTruthy();
    expect(screen.queryByText('Milk')).toBeNull();
    fireEvent.press(screen.getByLabelText('List: Groceries, 0/1'));
    expect(screen.getByText('Milk')).toBeTruthy();
    expect(screen.getByLabelText('New item: Add to Groceries')).toBeTruthy();
  });

  it('an event inside a list opens its page instead of expanding', () => {
    render(<SubListsSection title="Events" lists={[{ task: { _id: 'e' }, list: { _id: 'launch', name: 'Launch party', type: 'event', done: 0, total: 0 } }]} />);
    expect(screen.getByText('Events (1)')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Event: Launch party'));
    expect(mockNavigate).toHaveBeenCalledWith('ListDetail', { listId: 'launch' });
  });

  it('renders nothing without lists', () => {
    render(<SubListsSection lists={[]} />);
    expect(screen.queryByText(/Lists/)).toBeNull();
  });
});
