import { render, screen } from '@testing-library/react';
import { ListTypeBadge } from './ListTypeBadge';

describe('ListTypeBadge', () => {
  it('names the type with the theme’s accent badge, the same for every type', () => {
    const { container, rerender } = render(<ListTypeBadge type="project" />);
    expect(screen.getByText('Project')).toBeInTheDocument();
    const projectClass = container.firstElementChild?.className;
    rerender(<ListTypeBadge type="guests" />);
    expect(screen.getByText('Guest list')).toBeInTheDocument();
    expect(container.firstElementChild?.className).toBe(projectClass);
  });
});
