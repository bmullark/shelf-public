import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Task } from '@indy-kitty/shared';
import { GuestListPanel } from './GuestListPanel';

const mockGuest = (id: string, title: string, rsvp?: Task['rsvp']): Task =>
  ({ _id: id, title, state: rsvp && rsvp.status !== 'pending' ? 'done' : 'todo', rsvp } as Task);

const mockGuests = [
  mockGuest('1', 'Aoife Murphy', { status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: 'Can’t wait!' }),
  mockGuest('2', 'Ciarán Murphy', { status: 'no', party: 'The Murphys' }),
  mockGuest('3', 'Sam Taylor', { status: 'pending', party: 'Sam Taylor' }),
];

jest.mock('@indy-kitty/shared', () => {
  const actual = jest.requireActual('@indy-kitty/shared');
  return {
    ...actual,
    useGetListQuery: () => ({ data: { list: { _id: 'g1', name: 'Our wedding guests', type: 'guests' }, tasks: mockGuests }, isLoading: false }),
  };
});

const renderPanel = (props = {}) =>
  render(
    <MemoryRouter>
      <GuestListPanel listId="g1" {...props} />
    </MemoryRouter>
  );

const tile = (label: string) => screen.getByText(label, { selector: 'dt' }).nextSibling?.textContent;

describe('GuestListPanel', () => {
  it('shows reply totals while collapsed', () => {
    renderPanel();
    expect(tile('Yes')).toBe('1');
    expect(tile('No')).toBe('1');
    expect(tile('Unanswered')).toBe('1');
    expect(tile('Total')).toBe('3');
    expect(screen.getByText('1 coming the day after · 1 with dietary needs')).toBeInTheDocument();
    expect(screen.queryByText('Aoife Murphy')).not.toBeInTheDocument();
  });

  it('expands to every guest with their reply, dietary needs and messages', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /show guests/i }));
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText('Sam Taylor')).toBeInTheDocument();
    expect(screen.getByText('Vegetarian')).toBeInTheDocument();
    expect(screen.getByText('Can’t wait!')).toBeInTheDocument();
  });

  it('filters to the guests who have not answered', () => {
    renderPanel({ defaultOpen: true });
    fireEvent.click(screen.getByRole('button', { name: /unanswered/i }));
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([expect.stringContaining('Sam Taylor')]);
  });
});
