import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CircleTodaySection } from '../CircleTodaySection';

const mockNavigate = jest.fn();
const mockMarkSeen = jest.fn();
const mockSend = jest.fn(() => ({ unwrap: () => Promise.resolve({ delivered: true }) }));
let mockCircle: unknown;
let mockEncouragements: unknown[];

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetCircleQuery: () => ({ data: mockCircle }),
  useGetEncouragementsQuery: () => ({ data: { encouragements: mockEncouragements } }),
  useMarkEncouragementSeenMutation: () => [mockMarkSeen],
  useSendEncouragementMutation: () => [mockSend],
}));

const sam = { _id: 'sam', name: 'Sam Doe' };
const day = { sharesDay: true, detail: 'progress', progress: { done: 2, inProgress: 0, total: 5 }, items: [], week: null, lists: [] };

beforeEach(() => {
  jest.clearAllMocks();
  mockCircle = { shares: [], following: [], invitations: [], moments: [], preferences: {} };
  mockEncouragements = [];
});

describe('CircleTodaySection', () => {
  it('stays hidden until you share or follow someone', () => {
    render(<CircleTodaySection date="2026-12-13" />);
    expect(screen.queryByLabelText('Your circle')).toBeNull();
  });

  it('rings each person you follow and opens their day', () => {
    mockCircle = { shares: [], following: [{ person: sam, follows: [], muted: false, day }], invitations: [], moments: [], preferences: {} };
    render(<CircleTodaySection date="2026-12-13" />);
    expect(screen.getByText('Sam')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Sam Doe: 2 of 5 done'));
    expect(mockNavigate).toHaveBeenCalledWith('PersonDay', { userId: 'sam', date: '2026-12-13' });
  });

  it('shows notes and nudges until thanked, and who cheered your day', () => {
    mockEncouragements = [
      { _id: 'n1', kind: 'plan_note', from: sam, text: 'Good luck today!', seenAt: null, targetKey: 'date:2026-12-13' },
      { _id: 'n2', kind: 'nudge', from: sam, template: 'walk_later', text: '', seenAt: null, targetKey: 'date:2026-12-13' },
      { _id: 'c1', kind: 'cheer', from: sam, emoji: '🔥', targetKey: 'date:2026-12-13' },
    ];
    render(<CircleTodaySection date="2026-12-13" />);
    expect(screen.getByText('Good luck today!')).toBeTruthy();
    expect(screen.getByText('Fancy a walk later?')).toBeTruthy();
    expect(screen.getByLabelText('🔥 from Sam Doe')).toBeTruthy();
    fireEvent.press(screen.getAllByText('Thanks')[0]);
    expect(mockMarkSeen).toHaveBeenCalledWith('n1');
  });

  it('shows a celebration and cheers it', () => {
    mockCircle = {
      shares: [],
      following: [{ person: sam, follows: [], muted: false, day }],
      invitations: [],
      moments: [{ _id: 'm1', kind: 'day_done', label: '', day: '2026-12-13', createdAt: '', person: sam, myCheer: null }],
      preferences: {},
    };
    render(<CircleTodaySection date="2026-12-13" />);
    expect(screen.getByText('🎉 Sam finished their day')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Cheer Sam Doe 🔥'));
    expect(mockSend).toHaveBeenCalledWith({ to: 'sam', kind: 'cheer', day: '2026-12-13', moment: 'm1', emoji: '🔥' });
  });
});
