import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import type { Task } from '@indy-kitty/shared';
import { GuestListPanel } from '../GuestListPanel';

const mockGuest = (id: string, title: string, rsvp?: Task['rsvp']): Task =>
  ({ _id: id, title, state: rsvp && rsvp.status !== 'pending' ? 'done' : 'todo', rsvp } as Task);

const mockGuests = [
  mockGuest('1', 'Aoife Murphy', { status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: 'Can’t wait!' }),
  mockGuest('2', 'Ciarán Murphy', { status: 'no', party: 'The Murphys' }),
  mockGuest('3', 'Sam Taylor', { status: 'pending', party: 'Sam Taylor' }),
];

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetListQuery: () => ({ data: { list: { _id: 'g1', name: 'Guests', type: 'guests' }, tasks: mockGuests }, isLoading: false }),
}));

describe('GuestListPanel', () => {
  it('shows reply totals, then every guest when expanded', () => {
    render(<GuestListPanel listId="g1" />);
    expect(screen.getByLabelText('Yes: 1')).toBeTruthy();
    expect(screen.getByLabelText('Unanswered: 1')).toBeTruthy();
    expect(screen.getByLabelText('Total: 3')).toBeTruthy();
    expect(screen.queryByText('Aoife Murphy')).toBeNull();

    fireEvent.press(screen.getByLabelText('Show guests'));
    expect(screen.getByText('Aoife Murphy')).toBeTruthy();
    expect(screen.getByText('Vegetarian')).toBeTruthy();
    expect(screen.getByText('Can’t wait!')).toBeTruthy();
  });

  it('filters to guests who have not answered', () => {
    render(<GuestListPanel listId="g1" defaultOpen />);
    fireEvent.press(screen.getByText('Unanswered 1'));
    expect(screen.getByText('Sam Taylor')).toBeTruthy();
    expect(screen.queryByText('Aoife Murphy')).toBeNull();
  });
});
