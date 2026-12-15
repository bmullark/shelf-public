import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DialogHost } from '../../components/ui';
import { Circle } from './Circle';

let mockCircle: unknown;
const mockUpdateShare = jest.fn();
const mockDeleteShare = jest.fn();
const mockCreateShare = jest.fn();
const mockSetStatus = jest.fn();
const mockUpdatePrefs = jest.fn();

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetCircleQuery: () => ({ data: mockCircle, isLoading: false, isError: false }),
  useUpdateCircleShareMutation: () => [mockUpdateShare],
  useDeleteCircleShareMutation: () => [mockDeleteShare],
  useCreateCircleShareMutation: () => [mockCreateShare, { isLoading: false }],
  useSetCircleFollowStatusMutation: () => [mockSetStatus],
  useUpdateCirclePreferencesMutation: () => [mockUpdatePrefs],
  useSendEncouragementMutation: () => [jest.fn()],
  useGetListsQuery: () => ({ data: { lists: [{ _id: 'l1', name: 'Wedding' }] } }),
  useGetGroupsQuery: () => ({ data: { groups: [{ _id: 'g1', name: 'Household' }] } }),
  useGetContactsQuery: () => ({ data: { contacts: [{ _id: 'u1', name: 'Leo Park' }] } }),
}));

const leo = { _id: 'leo', name: 'Leo Park' };
const day = { sharesDay: true, detail: 'progress', progress: { done: 1, inProgress: 0, total: 3 }, items: [], week: null, lists: [] };
const share = {
  _id: 's1',
  subject: 'daily_plan',
  list: null,
  detail: 'progress',
  celebrate: false,
  pausedUntil: null,
  audience: { group: { _id: 'g1', name: 'Household', type: 'household' }, user: null },
  followers: [{ _id: 'leo', name: 'Leo Park', accepted: true }],
};
const base = { date: '2026-12-14', shares: [], following: [], invitations: [], moments: [], preferences: {} };

const renderPage = (path = '/circle') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Circle />
      <DialogHost />
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockCreateShare.mockImplementation(() => ({ unwrap: () => Promise.resolve({}) }));
});

describe('Circle (web)', () => {
  it('invites you to share when you share nothing yet', () => {
    mockCircle = base;
    renderPage();
    expect(screen.getByText(/Nobody sees anything until they follow/)).toBeInTheDocument();
    expect(screen.getByText(/When someone shares with you/)).toBeInTheDocument();
  });

  it('changes detail, celebrations and pauses a share', () => {
    mockCircle = { ...base, shares: [share] };
    renderPage();
    expect(screen.getByText('My day · Household')).toBeInTheDocument();
    expect(screen.getByText('Following: Leo')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Titles too' }));
    expect(mockUpdateShare).toHaveBeenCalledWith({ id: 's1', detail: 'titles' });
    fireEvent.click(screen.getByLabelText('Tell them when I finish my day'));
    expect(mockUpdateShare).toHaveBeenCalledWith({ id: 's1', celebrate: true });
    fireEvent.click(screen.getByRole('button', { name: 'Pause today' }));
    expect(mockUpdateShare).toHaveBeenCalledWith(expect.objectContaining({ id: 's1', pausedUntil: expect.any(String) }));
  });

  it('asks before stopping a share', async () => {
    mockCircle = { ...base, shares: [share] };
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Stop sharing' }));
    await screen.findByText('Stop sharing with Household?');
    expect(mockDeleteShare).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Stop sharing' })[1]);
    await waitFor(() => expect(mockDeleteShare).toHaveBeenCalledWith('s1'));
  });

  it('mutes someone you follow without telling them', () => {
    mockCircle = { ...base, following: [{ person: leo, follows: [{ _id: 'f1', status: 'following' }], muted: false, day }] };
    renderPage();
    expect(screen.getByRole('link', { name: /Leo Park/ })).toHaveAttribute('href', '/circle/leo');
    fireEvent.click(screen.getByRole('button', { name: 'Mute' }));
    expect(mockSetStatus).toHaveBeenCalledWith({ id: 'f1', action: 'mute' });
  });

  it('shares a list picked from its actions with a group', async () => {
    mockCircle = base;
    renderPage('/circle?share=&list=l1');
    expect(screen.getByRole('dialog', { name: 'Share with my circle' })).toBeInTheDocument();
    expect(screen.getByLabelText('List')).toHaveValue('l1');
    fireEvent.change(screen.getByLabelText('With'), { target: { value: 'group:g1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() =>
      expect(mockCreateShare).toHaveBeenCalledWith({ audience: { group: 'g1' }, subject: 'list', detail: 'progress', celebrate: false, list: 'l1' })
    );
  });

  it('switches what I receive and quiet hours', () => {
    mockCircle = base;
    renderPage();
    fireEvent.click(screen.getByLabelText('Nudges'));
    expect(mockUpdatePrefs).toHaveBeenCalledWith({ receive: { nudges: false } });
    fireEvent.click(screen.getByRole('button', { name: '23:00–09:00' }));
    expect(mockUpdatePrefs).toHaveBeenCalledWith({ quietHours: { start: '23:00', end: '09:00' } });
  });
});
