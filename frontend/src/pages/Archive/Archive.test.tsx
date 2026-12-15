import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Archive } from './Archive';

const mockArchive = jest.fn(() => ({ unwrap: () => Promise.resolve({}) }));
const mockDay = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString();
const mockLists = [
  { _id: 'dinner', name: 'Declan’s dinner', type: 'event', owner: 'me', deadline: mockDay(-3), archivedAt: mockDay(-2) },
  { _id: 'shop', name: 'Dinner shopping', type: 'shopping', owner: 'me', parentList: 'dinner', archivedAt: mockDay(-2) },
  { _id: 'old', name: 'Old project', type: 'project', owner: 'me', archivedAt: mockDay(-10) },
];
const mockArchiveTask = jest.fn();
const mockTasks = [{ _id: 'milk', title: 'Milk', list: { _id: 'shop', name: 'Groceries' }, archivedAt: mockDay(-1) }];
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me' } } }),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetListsQuery: () => ({ data: { lists: mockLists }, isLoading: false }),
  useArchiveListMutation: () => [mockArchive, { isLoading: false }],
  useDeleteListMutation: () => [jest.fn(), { isLoading: false }],
  useGetTasksQuery: () => ({ data: { tasks: mockTasks } }),
  useArchiveTaskMutation: () => [mockArchiveTask, { isLoading: false }],
}));

const renderPage = () => render(<MemoryRouter><Archive /></MemoryRouter>);

describe('Archive', () => {
  it('lists past events and archived lists, not the lists inside them', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Past events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Declan’s dinner/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Old project/ })).toBeInTheDocument();
    expect(screen.queryByText('Dinner shopping')).not.toBeInTheDocument();
  });

  it('restores an archived list but not a past event', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Declan’s dinner' }));
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Old project' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restore' }));
    expect(mockArchive).toHaveBeenCalledWith({ id: 'old', archived: false });
  });

  it('lists archived tasks with their list, and restores one', () => {
    renderPage();
    expect(screen.getByText(/Groceries · Archived/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(mockArchiveTask).toHaveBeenCalledWith({ id: 'milk', archived: false });
  });
});
