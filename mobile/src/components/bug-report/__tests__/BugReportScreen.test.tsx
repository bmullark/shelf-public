import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { BugReportScreen } from '../../../screens/BugReportScreen';

const mockCreate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({ params: { from: 'Calendar' } }),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateTicketMutation: () => [mockCreate, { isLoading: false }],
}));

beforeEach(() => mockCreate.mockReset());

describe('BugReportScreen', () => {
  it('asks for a summary before sending', () => {
    render(<BugReportScreen />);
    fireEvent.press(screen.getByText('Send report'));
    expect(screen.getByText('Say in a few words what went wrong.')).toBeTruthy();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('sends the report with the screen it came from', async () => {
    mockCreate.mockReturnValue({ unwrap: () => Promise.resolve({ ticket: { number: 4 } }) });
    render(<BugReportScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('e.g. The calendar is blank on Sundays'), 'Calendar is blank');
    fireEvent.press(screen.getByText('Can’t continue'));
    fireEvent.press(screen.getByText('Send report'));

    await waitFor(() => expect(screen.getByText(/ticket #4/)).toBeTruthy());
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Calendar is blank', severity: 'blocking', context: expect.objectContaining({ screen: 'Calendar' }) })
    );
  });
});
