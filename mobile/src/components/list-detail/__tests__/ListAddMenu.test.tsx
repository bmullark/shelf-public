import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ListAddMenu } from '../ListAddMenu';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));

describe('ListAddMenu', () => {
  it('adds an item, a note or a list to the named list', () => {
    const onClose = jest.fn();
    const onAddList = jest.fn();
    render(<ListAddMenu visible listName="Groceries" onClose={onClose} onAddItem={jest.fn()} onAddNote={jest.fn()} onAddList={onAddList} />);
    expect(screen.getByText('Add to Groceries')).toBeTruthy();
    expect(screen.getByText('Item')).toBeTruthy();
    expect(screen.getByText('Note')).toBeTruthy();
    fireEvent.press(screen.getByText('List'));
    expect(onClose).toHaveBeenCalled();
    expect(onAddList).toHaveBeenCalled();
  });
});
