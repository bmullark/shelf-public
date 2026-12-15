import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders without crashing and redirects unauthenticated users to login', () => {
    render(<App />);
    // Unauthenticated users land on the login route.
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });
});
