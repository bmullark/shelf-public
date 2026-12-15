import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserMenu } from './UserMenu';

let mockAuth: Record<string, unknown> = {};
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: mockAuth }),
  useDispatch: () => jest.fn(),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useLogoutMutation: () => [jest.fn()],
  useGetPersonasQuery: () => ({ data: { personas: [] } }),
  useImpersonatePersonaMutation: () => [jest.fn(), { isLoading: false, isError: false }],
}));

const renderMenu = (onReportBug = jest.fn()) =>
  render(
    <MemoryRouter>
      <UserMenu onReportBug={onReportBug} />
    </MemoryRouter>,
  );

const trigger = () => screen.getByRole('button', { name: 'Account menu' });

describe('UserMenu', () => {
  beforeEach(() => {
    mockAuth = { user: { _id: 'me', name: 'Sam Doe' }, impersonator: null };
  });

  it('keeps secondary pages hidden until the avatar is clicked', () => {
    renderMenu();
    expect(screen.queryByRole('link', { name: /Workouts/ })).not.toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    for (const name of [/Workouts/, /Templates/, /Archive/, /Settings/]) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: /Report a bug/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Log out/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Admin/ })).not.toBeInTheDocument();
    expect(screen.queryByText('View as')).not.toBeInTheDocument();
  });

  it('shows admin tools to admins', () => {
    mockAuth = { user: { _id: 'me', name: 'Sam Doe', isAdmin: true }, impersonator: null };
    renderMenu();
    fireEvent.click(trigger());
    expect(screen.getByRole('link', { name: /Admin/ })).toBeInTheDocument();
    expect(screen.getByText('View as')).toBeInTheDocument();
  });

  it('closes on Escape, outside click, and after reporting a bug', () => {
    const onReportBug = jest.fn();
    renderMenu(onReportBug);

    fireEvent.click(trigger());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger());
    fireEvent.mouseDown(document.body);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole('button', { name: /Report a bug/ }));
    expect(onReportBug).toHaveBeenCalled();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});
