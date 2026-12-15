import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { EventForm } from './EventForm';

const mockCreateList = jest.fn();
const mockCreateSubList = jest.fn();
const created = (id: string) => () => ({ unwrap: () => Promise.resolve({ list: { _id: id } }) });
const mockMutation = () => [jest.fn(), { isLoading: false }];
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetEventQuery: () => ({ data: undefined }),
  useGetListsQuery: () => ({ data: { lists: [{ _id: 'dinner', name: 'Declan’s dinner', type: 'event' }] } }),
  useCreateEventMutation: () => mockMutation(),
  useUpdateEventMutation: () => mockMutation(),
  useSetEventOccurrenceMutation: () => mockMutation(),
  useCreateListMutation: () => [mockCreateList, { isLoading: false }],
  useCreateSubListMutation: () => [mockCreateSubList, { isLoading: false }],
}));

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/events/new" element={<EventForm />} />
        <Route path="/lists/:id" element={<p>List page</p>} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  mockCreateList.mockReset().mockImplementation(created('new'));
  mockCreateSubList.mockReset().mockImplementation(created('sub'));
});

describe('EventForm (web)', () => {
  it('a calendar day opens a one-off event on that date; Recurring shows the schedule', () => {
    renderAt('/events/new?date=2026-12-20');
    expect(screen.getByLabelText('Starts')).toHaveValue('2026-12-20');
    expect(screen.queryByText(/Repeats on/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Recurring' }));
    expect(screen.queryByLabelText('Starts')).not.toBeInTheDocument();
  });

  it('creates the one-off event as a dated event list and opens it', async () => {
    renderAt('/events/new?date=2026-12-20');
    fireEvent.change(screen.getByPlaceholderText('Declan’s dinner, Moving day, Trip to Cork…'), { target: { value: 'Moving day' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));
    await waitFor(() => expect(screen.getByText('List page')).toBeInTheDocument());
    expect(mockCreateList).toHaveBeenCalledWith(expect.objectContaining({ name: 'Moving day', type: 'event' }));
  });

  it('a deadline is a project due on the day, or at a time once one is set', async () => {
    renderAt('/events/new?date=2026-12-20');
    fireEvent.click(screen.getByRole('button', { name: 'Deadline' }));
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-20');
    expect(screen.queryByLabelText('Time')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Due at a set time'));
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '16:30' } });
    fireEvent.change(screen.getByPlaceholderText('Tax return, Thesis hand-in, Visa application…'), { target: { value: 'Tax return' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create deadline' }));
    await waitFor(() =>
      expect(mockCreateList).toHaveBeenCalledWith({ name: 'Tax return', description: '', type: 'project', deadline: new Date(2026, 11, 20, 16, 30).toISOString(), allDay: false })
    );
  });

  it('inside an event: one-off or deadline, made inside it', async () => {
    renderAt('/events/new?listId=dinner');
    expect(screen.queryByRole('button', { name: 'Recurring' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deadline' })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Declan’s dinner, Moving day, Trip to Cork…'), { target: { value: 'Drinks after' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));
    await waitFor(() => expect(mockCreateSubList).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'dinner', name: 'Drinks after' })));
  });
});
