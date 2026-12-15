import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Task } from '@indy-kitty/shared';
import { LinkedTasksSection } from '../LinkedTasksSection';

const mockCreate = jest.fn((_arg: unknown) => ({ unwrap: () => Promise.resolve({}) }));
const mockSetLinked = jest.fn((_arg: unknown) => ({ unwrap: () => Promise.resolve({}) }));
const mockComplete = jest.fn((_arg: unknown) => ({ unwrap: () => Promise.resolve({}) }));
jest.mock('../LinkTaskPickerModal', () => ({ LinkTaskPickerModal: () => null }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateEventLinkedTaskMutation: () => [mockCreate, { isLoading: false }],
  useSetEventLinkedTaskMutation: () => [mockSetLinked, { isLoading: false }],
  useCompleteTaskMutation: () => [mockComplete, { isLoading: false }],
  useUpdateTaskMutation: () => [jest.fn(), { isLoading: false }],
}));

const tasks = [{ _id: 'p1', title: 'Practise scales', state: 'todo' }] as unknown as Task[];

describe('LinkedTasksSection', () => {
  it('lists linked tasks in a card: open, tick off, unlink, add inline', async () => {
    const onOpenTask = jest.fn();
    render(<LinkedTasksSection eventId="lesson" linkedTasks={tasks} onOpenTask={onOpenTask} />);
    expect(screen.getByText('Linked tasks (1)')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Practise scales'));
    expect(onOpenTask).toHaveBeenCalledWith('p1');
    fireEvent.press(screen.getByLabelText('Unlink Practise scales'));
    expect(mockSetLinked).toHaveBeenCalledWith({ id: 'lesson', taskId: 'p1', linked: false });
    const field = screen.getByLabelText('New item: Add a linked task, e.g. Practice scales');
    fireEvent.changeText(field, 'Listen to the piece');
    fireEvent(field, 'submitEditing');
    expect(mockCreate).toHaveBeenCalledWith({ id: 'lesson', title: 'Listen to the piece' });
    await waitFor(() => expect(screen.getByLabelText('New item: Add a linked task, e.g. Practice scales').props.value).toBe(''));
  });
});
