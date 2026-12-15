import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import type { Task } from '@indy-kitty/shared';
import { TaskSettingsSheet } from '../TaskSettingsSheet';

const mockArchive = jest.fn();
const mockDelete = jest.fn();
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@indy-kitty/ui-primitives', () => ({ ...jest.requireActual('@indy-kitty/ui-primitives'), showDialog: jest.fn() }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useArchiveTaskMutation: () => [mockArchive],
  useDeleteTaskMutation: () => [mockDelete],
}));

const task = { _id: 't1', title: 'Fix the gate' } as Task;
const onGone = jest.fn();
const open = (isOwner: boolean) => render(<TaskSettingsSheet task={task} visible isOwner={isOwner} onClose={jest.fn()} onGone={onGone} />);

beforeEach(() => {
  jest.clearAllMocks();
  mockArchive.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  mockDelete.mockReturnValue({ unwrap: () => Promise.resolve() });
});

describe('TaskSettingsSheet', () => {
  it('archives the task and leaves the screen', async () => {
    open(false);
    fireEvent.press(screen.getByText('Archive'));
    await waitFor(() => expect(onGone).toHaveBeenCalled());
    expect(mockArchive).toHaveBeenCalledWith({ id: 't1' });
  });

  it('only lets the owner delete, after confirming', async () => {
    open(false);
    expect(screen.queryByText('Delete')).toBeNull();
  });

  it('deletes once the owner confirms', async () => {
    open(true);
    fireEvent.press(screen.getByText('Delete'));
    const buttons = (showDialog as jest.Mock).mock.calls[0][2];
    buttons.find((b: { text: string }) => b.text === 'Delete').onPress();
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('t1'));
    expect(onGone).toHaveBeenCalled();
  });
});
