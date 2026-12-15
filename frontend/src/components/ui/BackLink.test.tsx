import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { BackLink } from './BackLink';

const app = (entries: string[]) =>
  render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route path="/tasks/:id" element={<BackLink fallback="/tasks" fallbackLabel="Tasks" />} />
        <Route path="/tasks" element={<p>All tasks</p>} />
        <Route path="/lists/:id" element={<p>The project</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('BackLink', () => {
  it('goes back to the page the user came from', () => {
    app(['/lists/reno', '/tasks/t1']);
    fireEvent.click(screen.getByRole('link', { name: 'Back' }));
    expect(screen.getByText('The project')).toBeInTheDocument();
  });

  it('opened directly, it names and opens the fallback page', () => {
    app(['/tasks/t1']);
    fireEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    expect(screen.getByText('All tasks')).toBeInTheDocument();
  });
});
