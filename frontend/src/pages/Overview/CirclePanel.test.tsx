import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CirclePanel } from './CirclePanel';

let mockCircle: unknown;
const mockSetStatus = jest.fn();
const mockSend = jest.fn();

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetCircleQuery: () => ({ data: mockCircle }),
  useSetCircleFollowStatusMutation: () => [mockSetStatus],
  useSendEncouragementMutation: () => [mockSend],
}));

const leo = { _id: 'leo', name: 'Leo Park' };
const day = { sharesDay: true, detail: 'titles', progress: { done: 2, inProgress: 1, total: 4 }, items: [], week: null, lists: [] };
const base = { date: '2026-12-13', shares: [], following: [], invitations: [], moments: [], preferences: {} };

const renderPanel = () =>
  render(
    <MemoryRouter>
      <CirclePanel date="2026-12-13" />
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockSend.mockImplementation(() => ({ unwrap: () => Promise.resolve({ delivered: true }) }));
});

describe('CirclePanel', () => {
  it('stays out of the way until you share or follow', () => {
    mockCircle = base;
    const { container } = renderPanel();
    expect(container).toBeEmptyDOMElement();
  });

  it('links each person you follow to their day with their progress', () => {
    mockCircle = { ...base, following: [{ person: leo, follows: [], muted: false, day }] };
    renderPanel();
    expect(screen.getByRole('link', { name: /Leo Park/ })).toHaveAttribute('href', '/circle/leo');
    expect(screen.getByText('2 of 4 done')).toBeInTheDocument();
  });

  it('summarises people who share only a week or lists', () => {
    const listsOnly = { ...day, sharesDay: false, lists: [{ _id: 'l', name: 'Podcast', detail: 'progress', progress: day.progress, items: [] }] };
    mockCircle = { ...base, following: [{ person: leo, follows: [], muted: false, day: listsOnly }] };
    renderPanel();
    expect(screen.getByText('Shares 1 list')).toBeInTheDocument();
  });

  it('accepts an invitation and cheers a celebration', () => {
    mockCircle = {
      ...base,
      invitations: [{ _id: 'f1', owner: leo, detail: 'progress', subject: 'weekly_intentions', list: null }],
      moments: [{ _id: 'm1', kind: 'day_done', label: '', day: '2026-12-13', createdAt: '', person: leo, myCheer: null }],
    };
    renderPanel();
    expect(screen.getByText('Leo Park wants to share how their week is going')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
    expect(mockSetStatus).toHaveBeenCalledWith({ id: 'f1', action: 'accept' });
    expect(screen.getByText('🎉 Leo finished their day')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cheer Leo Park 🎉' }));
    expect(mockSend).toHaveBeenCalledWith({ to: 'leo', kind: 'cheer', day: '2026-12-13', moment: 'm1', emoji: '🎉' });
  });
});
