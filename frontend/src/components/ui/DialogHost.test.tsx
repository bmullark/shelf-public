import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DialogHost } from './DialogHost';
import { alertDialog, confirmDialog } from './dialogs';

describe('themed dialogs', () => {
  it('confirmDialog resolves true on confirm and false on cancel', async () => {
    render(<DialogHost />);
    let answer: Promise<boolean> = Promise.resolve(false);
    act(() => {
      answer = confirmDialog({ title: 'Delete this task?', confirmLabel: 'Delete', destructive: true });
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await expect(answer).resolves.toBe(true);

    act(() => {
      answer = confirmDialog({ title: 'Skip this exercise?', confirmLabel: 'Skip' });
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await expect(answer).resolves.toBe(false);
  });

  it('alertDialog shows the message with OK', async () => {
    render(<DialogHost />);
    act(() => {
      alertDialog('Couldn’t log the set', 'Please try again.');
    });
    expect(await screen.findByText('Please try again.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(screen.queryByText('Please try again.')).not.toBeInTheDocument());
  });
});
