import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BugReportModal } from './BugReportModal';

const mockCreate = jest.fn();

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateTicketMutation: () => [mockCreate, { isLoading: false }],
}));

beforeEach(() => mockCreate.mockReset());

describe('BugReportModal', () => {
  it('asks for a summary before sending', () => {
    render(<BugReportModal onClose={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Say in a few words what went wrong.');
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('sends the report with the page it came from and shows the ticket number', async () => {
    mockCreate.mockReturnValue({ unwrap: () => Promise.resolve({ ticket: { number: 12 } }) });
    render(<BugReportModal onClose={jest.fn()} />);
    fireEvent.change(screen.getByLabelText('What went wrong?'), { target: { value: 'Calendar is blank' } });
    fireEvent.click(screen.getByLabelText(/Can’t continue/));
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('#12'));
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Calendar is blank', severity: 'blocking', context: expect.objectContaining({ platform: 'web', screen: '/' }) })
    );
  });
});
