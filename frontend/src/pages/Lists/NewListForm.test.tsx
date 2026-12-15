import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { List } from '@indy-kitty/shared';
import { NewListForm } from './NewListForm';

const mockCreateList = jest.fn();
const mockCreateSubList = jest.fn();
const created = (id: string) => () => ({ unwrap: () => Promise.resolve({ list: { _id: id } }) });

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me' } } }),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateListMutation: () => [mockCreateList, { isLoading: false }],
  useCreateSubListMutation: () => [mockCreateSubList, { isLoading: false }],
}));

const dinner = { _id: 'dinner', name: 'Declan’s dinner', type: 'event', owner: 'me', members: [], admins: [], attendance: [] } as unknown as List;
const onDone = jest.fn();

const renderForm = () =>
  render(
    <MemoryRouter initialEntries={['/lists']}>
      <Routes>
        <Route path="/lists" element={<NewListForm lists={[dinner]} onDone={onDone} />} />
        <Route path="/lists/:id" element={<p>List page</p>} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  mockCreateList.mockReset().mockImplementation(created('new'));
  mockCreateSubList.mockReset().mockImplementation(created('sub'));
  onDone.mockReset();
});

describe('NewListForm (web)', () => {
  it('a list’s deadline is a date, then an optional time', async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Thesis' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Chapters 3–5' } });
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'project' } });
    expect(screen.queryByLabelText('Ends')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Deadline'), { target: { value: '2026-12-24' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create list' }));
    await waitFor(() =>
      expect(mockCreateList).toHaveBeenCalledWith({ name: 'Thesis', description: 'Chapters 3–5', type: 'project', deadline: new Date(2026, 11, 24).toISOString(), allDay: true })
    );
    expect(onDone).toHaveBeenCalled();
  });

  it('type Event adds the list to an existing event, named after it', async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'event' } });
    fireEvent.change(screen.getByLabelText('Add to an event'), { target: { value: 'dinner' } });
    expect(screen.getByLabelText('Name')).toHaveValue('Declan’s dinner to-do');
    fireEvent.click(screen.getByRole('button', { name: 'Add to event' }));
    await waitFor(() =>
      expect(mockCreateSubList).toHaveBeenCalledWith({ parentId: 'dinner', name: 'Declan’s dinner to-do', description: '', type: 'standard', isPrivate: false })
    );
  });

  it('type Event with none picked makes a new event with the event form’s fields', async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'event' } });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Moving day' } });
    fireEvent.change(screen.getByLabelText('Starts'), { target: { value: '2026-12-20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));
    await waitFor(() => expect(screen.getByText('List page')).toBeInTheDocument());
    expect(mockCreateList).toHaveBeenCalledWith(expect.objectContaining({ name: 'Moving day', type: 'event' }));
  });
});
