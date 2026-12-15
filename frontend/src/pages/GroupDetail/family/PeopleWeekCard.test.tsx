import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Group, GroupScheduleResponse } from '@indy-kitty/shared';
import { PeopleWeekCard } from './PeopleWeekCard';

const mockCreateTask = jest.fn();
let mockSchedule: GroupScheduleResponse;

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetGroupScheduleQuery: () => ({ data: mockSchedule, isFetching: false }),
  useCreateTaskMutation: () => [mockCreateTask, { isLoading: false }],
}));

const claire = { _id: 'claire', name: 'Claire Brennan' };
const mark = { _id: 'mark', name: 'Mark Brennan' };
const mia = { _id: 'mia', name: 'Mia Brennan' };
const group = { _id: 'fam', name: 'The Brennans', users: [claire, mark, mia], admins: ['claire', 'mark'], owner: 'claire' } as unknown as Group;
const today = new Date();
const due = String(new Date(today.getFullYear(), today.getMonth(), today.getDate(), 17).getTime());

const renderCard = (me = 'claire') =>
  render(
    <MemoryRouter>
      <PeopleWeekCard group={group} me={me} />
    </MemoryRouter>
  );

beforeEach(() => {
  mockCreateTask.mockReset();
  mockSchedule = {
    from: '',
    to: '',
    members: [claire, mark, mia],
    lists: [],
    occurrences: [],
    routines: [{ _id: 'cat', title: 'Feed the cat', assignees: [mia] }],
    tasks: [
      { _id: 'maths', title: 'Maths worksheet', state: 'todo', deadline: due, list: 'homework', assignees: [mia] },
      { _id: 'essay', title: 'Book review', state: 'done', deadline: due, list: 'homework', assignees: [mia] },
      { _id: 'chk', title: 'Check Mia’s book review', state: 'todo', deadline: due, list: 'homework', assignees: [claire], checkOf: { _id: 'essay', title: 'Book review', state: 'done', assignees: [mia] } },
      { _id: 'fee', title: 'Pay the trip fee', state: 'todo', deadline: due, list: 'admin', assignees: [mark] },
    ],
  } as unknown as GroupScheduleResponse;
});

describe('PeopleWeekCard', () => {
  it('shows each person’s week with their regular jobs, and how checks stand', () => {
    renderCard();
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('Mia')).toBeInTheDocument();
    expect(screen.getByText('1 regular job')).toBeInTheDocument();
    expect(screen.getByText('Maths worksheet')).toBeInTheDocument();
    expect(screen.getByText('ready to check')).toBeInTheDocument();
  });

  it('lets a parent add a check on a child’s unchecked task, not on another parent’s', () => {
    renderCard();
    expect(screen.queryByLabelText(/Add a check on Pay the trip fee/)).toBeNull();
    expect(screen.queryByLabelText(/Add a check on Book review/)).toBeNull();
    fireEvent.click(screen.getByLabelText('Add a check on Maths worksheet for me'));
    expect(mockCreateTask).toHaveBeenCalledWith({ title: 'Check Mia’s Maths worksheet', list: 'homework', deadline: due, assignees: ['claire'], checkOf: 'maths' });
  });

  it('gives a child no check buttons', () => {
    renderCard('mia');
    expect(screen.queryByLabelText(/Add a check/)).toBeNull();
  });
});
