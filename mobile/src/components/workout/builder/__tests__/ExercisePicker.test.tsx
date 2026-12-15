import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Task } from '@indy-kitty/shared';
import { ExercisePicker } from '../ExercisePicker';

const bank = [
  { _id: 'sq', title: 'Back squat', metadata: { muscleGroups: ['legs'] } },
  { _id: 'bp', title: 'Bench press', metadata: { muscleGroups: ['chest'] } },
] as unknown as Task[];

const renderPicker = (onCreateExercise = jest.fn(), onSelect = jest.fn()) =>
  render(<ExercisePicker visible exercises={bank} isCreating={false} onSelect={onSelect} onCreateExercise={onCreateExercise} onClose={jest.fn()} />);

describe('ExercisePicker', () => {
  it('offers New exercise at the top, above the bank', () => {
    const onCreateExercise = jest.fn();
    renderPicker(onCreateExercise);
    fireEvent.press(screen.getByText('+ New exercise'));
    fireEvent.changeText(screen.getByPlaceholderText('e.g. Romanian deadlift'), 'Hip thrust');
    fireEvent.press(screen.getByText('Create & add'));
    expect(onCreateExercise).toHaveBeenCalledWith('Hip thrust', { muscleGroups: undefined });
  });

  it('a search with no match offers to create it, named from the search', () => {
    const onCreateExercise = jest.fn();
    renderPicker(onCreateExercise);
    fireEvent.changeText(screen.getByPlaceholderText('Search by exercise, equipment, or muscle group'), 'Nordic curl');
    fireEvent.press(screen.getByText('Create “Nordic curl”'));
    expect(screen.getByDisplayValue('Nordic curl')).toBeTruthy();
    fireEvent.press(screen.getByText('Create & add'));
    expect(onCreateExercise).toHaveBeenCalledWith('Nordic curl', { muscleGroups: undefined });
  });

  it('picks an exercise from the bank', () => {
    const onSelect = jest.fn();
    renderPicker(jest.fn(), onSelect);
    fireEvent.press(screen.getByText('Bench press'));
    expect(onSelect).toHaveBeenCalledWith(bank[1]);
  });
});
