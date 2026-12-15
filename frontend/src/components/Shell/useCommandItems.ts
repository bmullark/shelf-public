import { useMemo } from 'react';
import { LIST_CATEGORY_LABELS, listCategory, topLevelLists, useGetGroupsQuery, useGetListsQuery } from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import { selectIsCoach } from '../../features/auth/authSlice';
import type { Command } from './commandSearch';
import { COACHING_NAV, USER_MENU_NAV, GROUPS_NAV, LISTS_NAV, PRIMARY_NAV } from './navItems';

const CREATE: Command[] = [
  { id: 'new-task', label: 'New task', hint: 'Create', to: '/tasks/new' },
  { id: 'new-event', label: 'New event', hint: 'Create', to: '/events/new' },
  { id: 'new-list', label: 'New list from a template', hint: 'Create', to: '/list-templates' },
];

/** Everything the palette can jump to: pages, create actions, lists and groups. */
export function useCommandItems(): Command[] {
  const isCoach = useAppSelector(selectIsCoach);
  const { data: listData } = useGetListsQuery();
  const { data: groupData } = useGetGroupsQuery();

  return useMemo(() => {
    const pages = [...PRIMARY_NAV, LISTS_NAV, GROUPS_NAV, ...(isCoach ? COACHING_NAV : []), ...USER_MENU_NAV].map((n) => ({
      id: `page:${n.to}`,
      label: n.label,
      hint: n.jump ? `Go to · g ${n.jump}` : 'Go to',
      to: n.to,
    }));
    const lists = topLevelLists(listData?.lists ?? [])
      .filter((l) => l.type !== 'guests')
      .map((l) => ({ id: `list:${l._id}`, label: l.name, hint: `List · ${LIST_CATEGORY_LABELS[listCategory(l.type)]}`, to: `/lists/${l._id}` }));
    const groups = (groupData?.groups ?? []).map((g) => ({
      id: `group:${g._id}`,
      label: g.name,
      hint: 'Group',
      to: `/groups/${g._id}`,
    }));
    return [...pages, ...CREATE, ...lists, ...groups];
  }, [isCoach, listData, groupData]);
}
