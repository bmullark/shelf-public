import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Group } from '@indy-kitty/shared';
import { AddExpenseSheet } from '../AddExpenseSheet';

const mockCreate = jest.fn();
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateExpenseMutation: () => [mockCreate, { isLoading: false }],
}));

const group = {
  _id: 'g',
  name: 'Weekenders',
  users: [
    { _id: 'a', name: 'Ana' },
    { _id: 'b', name: 'Ben' },
    { _id: 'c', name: 'Cat' },
  ],
  admins: [],
  owner: 'a',
  defaultCurrency: 'EUR',
} as unknown as Group;

const onClose = jest.fn();
const open = () => render(<AddExpenseSheet group={group} me="a" visible onClose={onClose} />);

beforeEach(() => {
  mockCreate.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) });
  onClose.mockReset();
});

describe('AddExpenseSheet', () => {
  it('splits equally across everyone by default, as the server will', () => {
    open();
    fireEvent.changeText(screen.getByPlaceholderText('0.00'), '10');
    expect(screen.getAllByText('€3.34')).toHaveLength(1);
    expect(screen.getAllByText('€3.33')).toHaveLength(2);
  });

  it('tells you what is missing instead of saving', () => {
    open();
    fireEvent.press(screen.getByText('Add'));
    expect(screen.getByText('Say what it was for')).toBeTruthy();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('saves an equal split for the ticked people, paid by whoever is picked', async () => {
    open();
    fireEvent.changeText(screen.getByPlaceholderText('Energy bill, groceries…'), 'Train tickets');
    fireEvent.changeText(screen.getByPlaceholderText('0.00'), '42,50');
    fireEvent.press(screen.getAllByText('Ben')[0]);
    fireEvent.press(screen.getAllByText('Cat')[1]);
    fireEvent.press(screen.getByText('Add'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockCreate).toHaveBeenCalledWith({
      groupId: 'g',
      description: 'Train tickets',
      amount: 4250,
      paidBy: 'b',
      splitType: 'equal',
      participants: ['a', 'b'],
    });
  });

  it('requires exact shares to add up to the total', async () => {
    open();
    fireEvent.changeText(screen.getByPlaceholderText('Energy bill, groceries…'), 'Dinner shop');
    fireEvent.changeText(screen.getAllByPlaceholderText('0.00')[0], '30');
    fireEvent.press(screen.getByText('Exact amounts'));
    fireEvent.changeText(screen.getByLabelText('You share'), '10');
    fireEvent.changeText(screen.getByLabelText('Ben share'), '10');
    fireEvent.changeText(screen.getByLabelText('Cat share'), '5');
    fireEvent.press(screen.getByText('Add'));
    expect(screen.getByText('The shares must add up to the total')).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText('Cat share'), '10');
    fireEvent.press(screen.getByText('Add'));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate.mock.calls[0][0].participants).toEqual([
      { user: 'a', owed: 1000 },
      { user: 'b', owed: 1000 },
      { user: 'c', owed: 1000 },
    ]);
  });
});
