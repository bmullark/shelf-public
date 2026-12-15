import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SubListsSection } from './SubListsSection';

const resolved = () => ({ unwrap: () => Promise.resolve({}) });
const mockCreate = jest.fn((_arg: unknown) => resolved());
const mockUpdate = jest.fn((_arg: unknown) => resolved());
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateTaskMutation: () => [mockCreate, { isLoading: false }],
  useUpdateTaskMutation: () => [mockUpdate, { isLoading: false }],
  useGetListQuery: () => ({
    isLoading: false,
    data: {
      tasks: [
        { _id: 'w1', title: 'Pick a domain', state: 'todo' },
        { _id: 'w2', title: 'Sketch homepage', state: 'done' },
      ],
    },
  }),
}));

const website = { task: { _id: 't1' }, list: { _id: 'web', name: 'Website', type: 'standard' as const, done: 1, total: 2 } };
const launch = { task: { _id: 't2' }, list: { _id: 'launch', name: 'Launch party', type: 'event' as const, done: 0, total: 0 } };

const renderSection = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe('SubListsSection', () => {
  beforeEach(() => {
    mockCreate.mockImplementation(resolved);
    mockUpdate.mockImplementation(resolved);
  });

  it('shows each list collapsed with progress; expanding shows open items to tick off and add to', async () => {
    renderSection(<SubListsSection lists={[website]} />);
    expect(screen.getByText('Lists (1)')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.queryByText('Pick a domain')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'List: Website, 1/2' }));
    expect(screen.getByText('Pick a domain')).toBeInTheDocument();
    expect(screen.queryByText('Sketch homepage')).toBeNull();
    fireEvent.click(screen.getByLabelText('Done: Pick a domain'));
    expect(mockUpdate).toHaveBeenCalledWith({ id: 'w1', data: { state: 'done' } });

    const field = screen.getByLabelText('New item: Add to Website');
    fireEvent.change(field, { target: { value: 'Write copy' } });
    fireEvent.submit(field);
    expect(mockCreate).toHaveBeenCalledWith({ title: 'Write copy', list: 'web' });
    await waitFor(() => expect(field).toHaveValue(''));

    fireEvent.click(screen.getByText('Show 1 done'));
    expect(screen.getByText('Sketch homepage')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open list ›' })).toHaveAttribute('href', '/lists/web');
  });

  it('an event inside a list links to its page instead of expanding', () => {
    renderSection(<SubListsSection title="Events" lists={[launch]} />);
    expect(screen.getByText('Events (1)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Event: Launch party' })).toHaveAttribute('href', '/lists/launch');
  });
});
