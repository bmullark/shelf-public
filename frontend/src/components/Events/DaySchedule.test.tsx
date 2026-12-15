import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DaySchedule } from './DaySchedule';

const today = new Date(2026, 11, 9, 12);
jest.mock('./useOccurrences', () => ({ useOccurrences: () => ({ occurrences: [] }) }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetCalendarQuery: () => ({
    data: { lists: [{ _id: 'dinner', name: 'Declan’s dinner', type: 'event', deadline: new Date(2026, 11, 9, 19).toISOString(), endsAt: null }] },
  }),
}));

describe('DaySchedule', () => {
  it('shows a dated event happening today, linked to its page', () => {
    render(<MemoryRouter><DaySchedule date={today} title={null} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /Declan’s dinner/ })).toHaveAttribute('href', '/lists/dinner');
    expect(screen.getByText(/19:00/)).toBeInTheDocument();
  });
});
