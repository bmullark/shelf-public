import React from 'react';
import { render, screen } from '@testing-library/react-native';
import type { Expense, Group, GroupBalances, Settlement } from '@indy-kitty/shared';
import { KittySection } from '../KittySection';

const p = (id: string, name: string) => ({ _id: id, name });
const leo = p('leo', 'Leo');
const ana = p('ana', 'Ana');
const tom = p('tom', 'Tom');

let mockBalances: GroupBalances;
let mockExpenses: Expense[];
let mockSettlements: Settlement[];

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetGroupBalancesQuery: () => ({ data: mockBalances, isLoading: false }),
  useGetGroupExpensesQuery: () => ({ data: { expenses: mockExpenses } }),
  useGetGroupSettlementsQuery: () => ({ data: { settlements: mockSettlements } }),
  useVoidExpenseMutation: () => [jest.fn(), { isLoading: false }],
  useCreateExpenseMutation: () => [jest.fn(), { isLoading: false }],
  useCreateSettlementMutation: () => [jest.fn(), { isLoading: false }],
}));

const group = { _id: 'g', name: '12 Elm Street', users: [leo, ana, tom], admins: ['tom'], owner: 'tom', defaultCurrency: 'EUR' } as unknown as Group;
const energy = {
  _id: 'e1',
  description: 'Energy bill',
  amount: 9000,
  currency: 'EUR',
  paidBy: tom,
  createdBy: 'tom',
  splitType: 'equal',
  date: '2026-12-01T10:00:00Z',
  participants: [leo, ana, tom].map((user) => ({ user, owed: 3000 })),
} as unknown as Expense;

beforeEach(() => {
  mockBalances = {
    currency: 'EUR',
    totalSpent: 9000,
    balances: [
      { user: tom, net: 6000 },
      { user: leo, net: -3000 },
      { user: ana, net: -3000 },
    ],
    transfers: [
      { from: leo, to: tom, amount: 3000 },
      { from: ana, to: tom, amount: 3000 },
    ],
  };
  mockExpenses = [energy];
  mockSettlements = [];
});

describe('KittySection', () => {
  it('leads with where you stand, then balances and suggested payments', () => {
    render(<KittySection group={group} me="leo" />);
    expect(screen.getByText(/You owe €30\.00/)).toBeTruthy();
    expect(screen.getByText(/is owed €60\.00/)).toBeTruthy();
    expect(screen.getByText(/You → Tom · €30\.00/)).toBeTruthy();
    expect(screen.getAllByText('Record')).toHaveLength(2);
  });

  it('shows what each expense meant for you, and only lets the payer, creator or an admin remove it', () => {
    const { rerender } = render(<KittySection group={group} me="leo" />);
    expect(screen.getByText('Energy bill')).toBeTruthy();
    expect(screen.getByText(/you borrowed €30\.00/)).toBeTruthy();
    expect(screen.queryByLabelText('Remove Energy bill')).toBeNull();

    rerender(<KittySection group={group} me="tom" />);
    expect(screen.getByText(/you lent €60\.00/)).toBeTruthy();
    expect(screen.getByLabelText('Remove Energy bill')).toBeTruthy();
  });

  it('lists payments back alongside expenses', () => {
    mockSettlements = [{ _id: 's1', from: ana, to: tom, amount: 3000, currency: 'EUR', method: 'Tikkie', date: '2026-12-05T10:00:00Z' } as unknown as Settlement];
    render(<KittySection group={group} me="tom" />);
    expect(screen.getByText('Ana paid You')).toBeTruthy();
    expect(screen.getByText(/Tikkie/)).toBeTruthy();
  });

  it('explains the kitty when nothing has been spent', () => {
    mockBalances = { currency: 'EUR', totalSpent: 0, balances: [], transfers: [] };
    mockExpenses = [];
    render(<KittySection group={group} me="leo" />);
    expect(screen.getByText('No shared costs yet')).toBeTruthy();
  });
});
