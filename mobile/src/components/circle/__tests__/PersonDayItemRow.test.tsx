import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PersonDayItemRow } from '../PersonDayItemRow';

describe('PersonDayItemRow', () => {
  it('lets you cheer a done item with one of the emojis', () => {
    const onCheer = jest.fn();
    render(<PersonDayItemRow item={{ task: 't1', title: 'Gym', status: 'done' }} onCheer={onCheer} />);
    fireEvent.press(screen.getByLabelText('Cheer Gym'));
    fireEvent.press(screen.getByLabelText('Cheer Gym 💪'));
    expect(onCheer).toHaveBeenCalledWith('t1', '💪');
  });

  it('offers no cheer on items not done yet', () => {
    render(<PersonDayItemRow item={{ task: 't2', title: 'Read', status: 'todo' }} onCheer={jest.fn()} />);
    expect(screen.queryByLabelText('Cheer Read')).toBeNull();
  });
});
