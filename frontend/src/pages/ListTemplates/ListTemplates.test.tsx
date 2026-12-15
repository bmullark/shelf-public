import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ListTemplates } from './ListTemplates';

jest.mock('@indy-kitty/shared', () => ({
  useGetListTemplatesQuery: () => ({ data: { templates: [] }, isLoading: false, error: undefined }),
}));
jest.mock('../../components/HouseholdChoresWizard', () => ({
  HouseholdChoresWizard: () => <div>chores wizard</div>,
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/list-templates" element={<div>browse templates</div>} />
        <Route path="/list-templates/:type" element={<ListTemplates />} />
      </Routes>
    </MemoryRouter>,
  );

describe('ListTemplates (UX audit F4)', () => {
  it('opens the chores wizard for household-chores', () => {
    renderAt('/list-templates/household-chores');
    expect(screen.getByText('chores wizard')).toBeInTheDocument();
  });

  it('redirects unknown template types back to browsing', () => {
    renderAt('/list-templates/shopping');
    expect(screen.getByText('browse templates')).toBeInTheDocument();
  });
});
