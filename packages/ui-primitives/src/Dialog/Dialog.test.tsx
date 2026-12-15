import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { DialogHost } from './DialogHost';
import { resetDialogs, showDialog } from './dialogStore';
import { Modal } from '../Modal/Modal';

afterEach(() => act(() => resetDialogs()));

describe('showDialog', () => {
  it('shows a themed dialog with the given buttons and runs the one pressed', () => {
    const onDelete = jest.fn();
    render(<DialogHost />);
    act(() => showDialog('Delete list?', 'This can’t be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDelete }]));
    expect(screen.getByText('This can’t be undone.')).toBeTruthy();
    fireEvent.press(screen.getByText('Delete'));
    expect(onDelete).toHaveBeenCalled();
    expect(screen.queryByText('Delete list?')).toBeNull();
  });

  it('defaults to OK and queues dialogs one at a time', () => {
    render(<DialogHost />);
    act(() => {
      showDialog('Saved');
      showDialog('Synced');
    });
    expect(screen.queryByText('Synced')).toBeNull();
    fireEvent.press(screen.getByText('OK'));
    expect(screen.getByText('Synced')).toBeTruthy();
  });

  it('draws inside the open modal rather than behind it', () => {
    render(
      <>
        <DialogHost />
        <Modal visible onClose={jest.fn()} title="New list">
          <Text>form</Text>
        </Modal>
      </>
    );
    act(() => showDialog('Couldn’t add the list'));
    expect(screen.getAllByText('Couldn’t add the list')).toHaveLength(1);
  });
});
