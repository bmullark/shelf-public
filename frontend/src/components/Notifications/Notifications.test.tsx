import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { AppNotification } from '@indy-kitty/shared';
import { DialogHost } from '../ui';
import { NotificationBell } from './NotificationBell';
import { notificationLink } from './notificationLink';

const mockMarkRead = jest.fn();
const mockMarkAll = jest.fn();
const mockAcceptGroup = jest.fn();
const mockDeclineGroup = jest.fn();
const ok = () => ({ unwrap: () => Promise.resolve({}) });

const note = (extra: Partial<AppNotification>): AppNotification =>
  ({ _id: 'n', recipient: 'me', type: 'task_assigned', title: 'T', message: 'M', read: false, createdAt: new Date().toISOString(), updatedAt: '', ...extra }) as AppNotification;

const mockNotifications = [
  note({ _id: 'n1', title: 'Sam assigned you Bins', actionType: 'view_task', data: { taskId: 't1' } }),
  note({ _id: 'n2', type: 'group_invitation', title: 'Join Housemates', actionType: 'accept_group_invitation', invitation: { status: 'pending' } as AppNotification['invitation'] }),
  note({ _id: 'n3', type: 'task_completed', title: 'Old news', read: true }),
];

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetUnreadNotificationCountQuery: () => ({ data: { count: 2 } }),
  useGetNotificationsQuery: () => ({ data: { notifications: mockNotifications, unreadCount: 2 }, isLoading: false }),
  useMarkNotificationAsReadMutation: () => [mockMarkRead],
  useMarkAllNotificationsAsReadMutation: () => [mockMarkAll, { isLoading: false }],
  // The shared hook's requests are covered by its own module; here we check the web's dialogs drive it.
  useNotificationActions: (ui: { confirmDecline: (t: string, m: string) => Promise<boolean> }) => (n: AppNotification) =>
    n.invitation?.status === 'pending'
      ? {
          onAccept: () => mockAcceptGroup(n._id),
          onDecline: async () => (await ui.confirmDecline('Decline invitation', 'Decline this invitation?')) && mockDeclineGroup(n._id),
          isAccepting: false,
          isDeclining: false,
        }
      : null,
}));

describe('notificationLink', () => {
  it('maps notifications to web pages', () => {
    expect(notificationLink(note({ actionType: 'view_task', data: { taskId: 't1' } }))).toBe('/tasks/t1');
    expect(notificationLink(note({ actionType: 'view_list', data: { listId: 'l1' } }))).toBe('/lists/l1');
    expect(notificationLink(note({ type: 'daily_plan_reminder', actionType: 'create_plan' }))).toBe('/home');
    expect(notificationLink(note({ type: 'weekly_plan_reminder', actionType: 'create_plan' }))).toBe('/week');
    expect(notificationLink(note({ actionType: 'view_task' }))).toBeNull();
    expect(notificationLink(note({ actionType: 'view_invitation', data: { token: 'x' } }))).toBeNull();
  });
});

describe('NotificationBell', () => {
  beforeEach(() => {
    [mockMarkRead, mockMarkAll, mockAcceptGroup, mockDeclineGroup].forEach((m) => m.mockImplementation(ok));
  });

  const renderBell = () =>
    render(
      <MemoryRouter initialEntries={['/overview']}>
        <Routes>
          <Route path="*" element={<><NotificationBell /><DialogHost /></>} />
          <Route path="/tasks/:id" element={<p>Task page</p>} />
        </Routes>
      </MemoryRouter>,
    );
  const openPanel = () => fireEvent.click(screen.getByRole('button', { name: 'Notifications, 2 unread' }));

  it('shows the unread count and opens the panel', () => {
    renderBell();
    expect(screen.queryByRole('region', { name: 'Notifications' })).not.toBeInTheDocument();
    openPanel();
    const panel = screen.getByRole('region', { name: 'Notifications' });
    expect(within(panel).getAllByRole('listitem')).toHaveLength(3);
  });

  it('opening a notification marks it read and goes to its page', () => {
    renderBell();
    openPanel();
    fireEvent.click(screen.getByRole('button', { name: /Sam assigned you Bins/ }));
    expect(mockMarkRead).toHaveBeenCalledWith('n1');
    expect(screen.getByText('Task page')).toBeInTheDocument();
  });

  it('accepts an invitation in place, and asks before declining', async () => {
    renderBell();
    openPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
    expect(mockAcceptGroup).toHaveBeenCalledWith('n2');

    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    const dialog = await screen.findByRole('dialog');
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' })));
    expect(mockDeclineGroup).not.toHaveBeenCalled();
  });

  it('marks everything read', () => {
    renderBell();
    openPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(mockMarkAll).toHaveBeenCalled();
  });
});
