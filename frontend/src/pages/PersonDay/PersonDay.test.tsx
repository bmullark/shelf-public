import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PersonDay } from './PersonDay';

let mockDay: unknown;
const mockSend = jest.fn();

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetPersonDayQuery: () => ({ data: mockDay, isLoading: false, isError: !mockDay }),
  useSendEncouragementMutation: () => [mockSend, { isLoading: false }],
}));

const today = new Date().toISOString().slice(0, 10);
const kate = { _id: 'kate', name: 'Kate Hughes' };

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/circle/kate']}>
      <Routes>
        <Route path="/circle/:userId" element={<PersonDay />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockSend.mockImplementation(() => ({ unwrap: () => Promise.resolve({ delivered: true }) }));
  mockDay = {
    person: kate,
    date: today,
    sharesDay: true,
    detail: 'titles',
    progress: { done: 1, inProgress: 0, total: 2 },
    items: [
      { task: 't1', title: 'Swim 30 lengths', status: 'done' },
      { task: 't2', title: 'Call Mum', status: 'todo' },
    ],
    week: { detail: 'titles', weekStart: '2026-12-07', intentions: [{ _id: 'i1', label: 'Swim', done: 1, target: 3, met: false }] },
    lists: [{ _id: 'z', name: 'Riso zine', detail: 'progress', progress: { done: 3, inProgress: 0, total: 5 }, items: [] }],
    myCheers: [],
    nudgedToday: true,
  };
});

describe('PersonDay', () => {
  it('shows their day, week and shared lists', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Kate Hughes' })).toBeInTheDocument();
    expect(screen.getAllByText('1 of 2 done').length).toBeGreaterThan(0);
    expect(screen.getByText('Swim · 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Riso zine' })).toBeInTheDocument();
  });

  it('cheers a done item, and only done items', () => {
    renderPage();
    expect(screen.queryByRole('button', { name: 'Cheer Call Mum' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cheer Swim 30 lengths' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cheer Swim 30 lengths 🔥' }));
    expect(mockSend).toHaveBeenCalledWith({ to: 'kate', kind: 'cheer', day: today, emoji: '🔥', task: 't1' });
  });

  it('leaves a note, and won’t nudge twice in a day', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Leave a note on their day'), { target: { value: 'Go Kate!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Leave note' }));
    expect(mockSend).toHaveBeenCalledWith({ to: 'kate', kind: 'plan_note', day: today, text: 'Go Kate!' });
    expect(screen.getByRole('button', { name: 'Nudged today' })).toBeDisabled();
  });

  it('says so when nothing is shared', () => {
    mockDay = undefined;
    renderPage();
    expect(screen.getByText('Nothing shared')).toBeInTheDocument();
  });
});
