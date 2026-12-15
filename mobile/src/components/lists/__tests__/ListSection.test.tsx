import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { List } from '@indy-kitty/shared';
import { ListSection } from '../ListSection';

const groceries = { _id: 'g', name: 'Groceries', type: 'shopping', owner: 'me', members: ['me'], taskCount: 3 } as unknown as List;

describe('ListSection', () => {
  it('long-pressing any list (not only events) offers its actions', () => {
    const onLongPress = jest.fn();
    render(<ListSection type="shopping" lists={[groceries]} currentUserId="me" onOpenList={jest.fn()} onLongPressList={onLongPress} onCreate={jest.fn()} />);
    fireEvent(screen.getByText('Groceries'), 'longPress');
    expect(onLongPress).toHaveBeenCalledWith(groceries);
  });
});
