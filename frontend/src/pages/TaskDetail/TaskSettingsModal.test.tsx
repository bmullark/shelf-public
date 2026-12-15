import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Task } from '@indy-kitty/shared';
import { confirmDialog } from '../../components/ui';
import { TaskSettingsModal } from './TaskSettingsModal';

const mockArchive = jest.fn();
const mockDelete = jest.fn();
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useArchiveTaskMutation: () => [mockArchive, { isLoading: false }],
  useDeleteTaskMutation: () => [mockDelete, { isLoading: false }],
}));
jest.mock('../../components/ui', () => ({ ...jest.requireActual('../../components/ui'), confirmDialog: jest.fn() }));

const task = { _id: 't1', title: 'Fix the gate' } as Task;
const onGone = jest.fn();
const open = (isOwner: boolean) => render(<TaskSettingsModal task={task} isOwner={isOwner} onClose={jest.fn()} onGone={onGone} />);

beforeEach(() => {
  jest.clearAllMocks();
  mockArchive.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  mockDelete.mockReturnValue({ unwrap: () => Promise.resolve() });
});

describe('TaskSettingsModal', () => {
  it('archives and leaves the page', async () => {
    open(false);
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(onGone).toHaveBeenCalled());
    expect(mockArchive).toHaveBeenCalledWith({ id: 't1' });
  });

  it('offers delete only to the owner, after confirming', async () => {
    open(false);
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('deletes once confirmed', async () => {
    (confirmDialog as jest.Mock).mockResolvedValue(true);
    open(true);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('t1'));
    expect(onGone).toHaveBeenCalled();
  });

  it('keeps it when the confirmation is cancelled', async () => {
    (confirmDialog as jest.Mock).mockResolvedValue(false);
    open(true);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(confirmDialog).toHaveBeenCalled());
    expect(mockDelete).not.toHaveBeenCalled();
  });
});
