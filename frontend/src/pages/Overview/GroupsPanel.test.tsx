import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Group } from '@indy-kitty/shared';
import { GroupsPanel } from './GroupsPanel';

describe('GroupsPanel', () => {
  it('links each group to its page', () => {
    const group = { _id: 'fam', name: 'The Brennans', users: ['a', 'b'] } as unknown as Group;
    render(
      <MemoryRouter>
        <GroupsPanel groups={[{ group, lists: [], openTasks: 3 }]} />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /The Brennans/ })).toHaveAttribute('href', '/groups/fam');
  });
});
