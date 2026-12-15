import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { groupListsByCategory, type List } from '@indy-kitty/shared';
import { getListColor } from '../../config/listColors';
import { CollapsibleGroup } from './CollapsibleGroup';
import { SidebarLink, SidebarSection } from './SidebarLink';
import { LISTS_NAV } from './navItems';
import styles from './Sidebar.module.css';

export const ListDot = ({ color }: { color?: number }) => (
  <span className={styles.dot} style={{ background: getListColor(color) }} aria-hidden />
);

export const ListLink = ({ list }: { list: List }) => (
  <SidebarLink to={`/lists/${list._id}`} nested icon={<ListDot color={list.color} />} trailing={list.incompleteCount || undefined}>
    {list.name}
  </SidebarLink>
);

/** Every top-level list, bucketed by type (Projects, Events, Household…). */
export const ListCategories = ({ lists }: { lists: List[] }) => {
  const categories = groupListsByCategory(lists).map((c) => ({ ...c, lists: [...c.lists].sort((a, b) => a.name.localeCompare(b.name)) }));
  return (
    <SidebarSection
      title="Lists"
      action={
        <Link to="/list-templates" className={styles.sectionAction} aria-label="New list">
          <Plus size={14} />
        </Link>
      }
    >
      {categories.map((c) => (
        <CollapsibleGroup key={c.type} label={c.label} count={c.lists.length} defaultOpen={c.type === 'project'}>
          {c.lists.map((l) => (
            <ListLink key={l._id} list={l} />
          ))}
        </CollapsibleGroup>
      ))}
      <SidebarLink to={LISTS_NAV.to} end>
        {LISTS_NAV.label}
      </SidebarLink>
    </SidebarSection>
  );
};
