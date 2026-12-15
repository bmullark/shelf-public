import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { PlanPrompt } from '../PlanPrompt';

const base = {
  isToday: true,
  emptyDateLabel: 'Fri 4 Dec',
  hasItems: false,
  userConfirmed: false,
  isConfirming: false,
  onPlanDay: jest.fn(),
  onConfirmPlan: jest.fn(),
};

describe('PlanPrompt', () => {
  it('shows only the Plan Your Day button before the day is planned', () => {
    const onPlanDay = jest.fn();
    render(<PlanPrompt {...base} onPlanDay={onPlanDay} />);
    expect(screen.queryByText(/Nothing planned/)).toBeNull();
    fireEvent.press(screen.getByText('Plan Your Day'));
    expect(onPlanDay).toHaveBeenCalled();
  });

  it('offers to confirm a planned but unconfirmed day', () => {
    const onConfirmPlan = jest.fn();
    render(<PlanPrompt {...base} hasItems onConfirmPlan={onConfirmPlan} />);
    fireEvent.press(screen.getByText('Looks good'));
    expect(onConfirmPlan).toHaveBeenCalled();
  });

  it('stays out of the way once the day is planned and confirmed', () => {
    render(<PlanPrompt {...base} hasItems userConfirmed />);
    expect(screen.queryByText('Plan Your Day')).toBeNull();
  });

  it('names the day when browsing another date', () => {
    render(<PlanPrompt {...base} isToday={false} />);
    expect(screen.getByText('Nothing planned for Fri 4 Dec')).toBeTruthy();
    expect(screen.queryByText('Plan Your Day')).toBeNull();
  });
});
