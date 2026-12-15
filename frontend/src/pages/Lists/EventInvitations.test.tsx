import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { List } from '@indy-kitty/shared';
import { EventInvitations } from './EventInvitations';

const mockSetAttendance = jest.fn();

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me' } } }),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useSetEventAttendanceMutation: () => [mockSetAttendance, { isLoading: false }],
}));

const list = (id: string, name: string, status: 'invited' | 'going') =>
  ({ _id: id, name, type: 'event', attendance: [{ user: 'me', status }] }) as unknown as List;

const renderInvites = (lists: List[]) =>
  render(
    <MemoryRouter>
      <EventInvitations lists={lists} />
    </MemoryRouter>
  );

beforeEach(() => mockSetAttendance.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) }));

describe('EventInvitations', () => {
  it('shows nothing without an unanswered invitation', () => {
    const { container } = renderInvites([list('party', 'Party', 'going')]);
    expect(container).toBeEmptyDOMElement();
  });

  it('accepts straight away and confirms before declining', async () => {
    renderInvites([list('dinner', 'Declan’s dinner', 'invited'), list('party', 'Party', 'going')]);
    expect(screen.getByText('Invitation')).toBeInTheDocument();
    expect(screen.queryByText('Party')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Going' }));
    await waitFor(() => expect(mockSetAttendance).toHaveBeenCalledWith({ listId: 'dinner', status: 'going' }));

    fireEvent.click(screen.getByRole('button', { name: 'Can’t go' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Can’t go' }));
    await waitFor(() => expect(mockSetAttendance).toHaveBeenLastCalledWith({ listId: 'dinner', status: 'declined' }));
  });
});
