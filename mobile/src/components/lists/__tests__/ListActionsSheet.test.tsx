import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ListActionsSheet } from '../ListActionsSheet';

const mockArchive = jest.fn(() => ({ unwrap: () => Promise.resolve({}) }));
const mockDelete = jest.fn(() => ({ unwrap: () => Promise.resolve({}) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('../../../store/hooks', () => ({ useAppSelector: (fn: (s: unknown) => unknown) => fn({ auth: { user: { _id: 'me' } } }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useArchiveListMutation: () => [mockArchive],
  useDeleteListMutation: () => [mockDelete],
}));

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString();
const dinner = { _id: 'dinner', name: 'Declan’s dinner', type: 'event' as const, owner: 'me', archivedAt: null, deadline: day(1), endsAt: null };

beforeEach(() => jest.clearAllMocks());

describe('ListActionsSheet', () => {
  it('lets the organiser archive an event', () => {
    render(<ListActionsSheet list={dinner} onClose={jest.fn()} />);
    fireEvent.press(screen.getByText('Archive'));
    expect(mockArchive).toHaveBeenCalledWith({ id: 'dinner' });
  });

  it('asks before deleting for good', () => {
    const { rerender } = render(<ListActionsSheet list={dinner} onClose={jest.fn()} />);
    fireEvent.press(screen.getByText('Delete'));
    rerender(<ListActionsSheet list={null} onClose={jest.fn()} />);
    expect(screen.getByText('Delete "Declan’s dinner"?')).toBeTruthy();
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('works on an ordinary list too, warning that delete takes its items for everyone', () => {
    const groceries = { ...dinner, _id: 'groceries', name: 'Groceries', type: 'shopping' as const, deadline: null };
    const { rerender } = render(<ListActionsSheet list={groceries} onClose={jest.fn()} />);
    fireEvent.press(screen.getByText('Archive'));
    expect(mockArchive).toHaveBeenCalledWith({ id: 'groceries' });
    fireEvent.press(screen.getByText('Delete'));
    rerender(<ListActionsSheet list={null} onClose={jest.fn()} />);
    expect(screen.getByText(/This deletes the list and all their items for everyone/)).toBeTruthy();
  });

  it('restores an archived list, but not a past event', () => {
    const { rerender } = render(<ListActionsSheet list={{ ...dinner, archivedAt: day(0) }} onClose={jest.fn()} />);
    fireEvent.press(screen.getByText('Restore'));
    expect(mockArchive).toHaveBeenCalledWith({ id: 'dinner', archived: false });

    rerender(<ListActionsSheet list={{ ...dinner, archivedAt: day(0), deadline: day(-3) }} onClose={jest.fn()} />);
    expect(screen.queryByText('Restore')).toBeNull();
  });

  it('tells people who aren’t the owner who can', () => {
    render(<ListActionsSheet list={{ ...dinner, owner: 'friend' }} onClose={jest.fn()} />);
    expect(screen.queryByText('Archive')).toBeNull();
    expect(screen.getByText('Only the organiser can archive or delete this event.')).toBeTruthy();
  });

  it('offers sharing progress with the circle to any member, not on archived lists', () => {
    const onShare = jest.fn();
    const theirs = { ...dinner, owner: 'someone-else', type: 'standard' as const, deadline: null };
    const { rerender } = render(<ListActionsSheet list={theirs} onClose={jest.fn()} onShareWithCircle={onShare} />);
    fireEvent.press(screen.getByText('Share progress with my circle'));
    expect(onShare).toHaveBeenCalled();
    rerender(<ListActionsSheet list={{ ...theirs, archivedAt: day(-1) }} onClose={jest.fn()} onShareWithCircle={onShare} />);
    expect(screen.queryByText('Share progress with my circle')).toBeNull();
  });
});
