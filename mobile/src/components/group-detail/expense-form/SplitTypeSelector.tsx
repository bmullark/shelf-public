import React from 'react';
import { SegmentedControl } from '@indy-kitty/ui-primitives';
import type { SplitType } from '@indy-kitty/shared';
import { useExpenseForm } from './ExpenseFormContext';

const OPTIONS: { label: string; value: SplitType }[] = [
  { label: 'Split equally', value: 'equal' },
  { label: 'Exact amounts', value: 'exact' },
];

/** Equal or exact split for the expense being added. */
export const SplitTypeSelector: React.FC = () => {
  const { draft, dispatch } = useExpenseForm();
  return <SegmentedControl options={OPTIONS} value={draft.splitType} onChange={(value) => dispatch({ type: 'splitType', value })} />;
};
