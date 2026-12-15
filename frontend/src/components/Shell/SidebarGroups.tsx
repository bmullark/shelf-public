import { Heart, Home, Briefcase, LayoutDashboard, Users } from 'lucide-react';
import type { Group, GroupType, List } from '@indy-kitty/shared';
import { CollapsibleGroup } from './CollapsibleGroup';
import { ListLink } from './ListCategories';
import { SidebarLink, SidebarSection } from './SidebarLink';
import { GROUPS_NAV, listsByGroup } from './navItems';

export const GROUP_ICON: Record<GroupType, typeof Users> = { household: Home, family: Heart, friends: Users, organisation: Briefcase };

/** The user's groups (people), each expanding to its page and the lists shared with it. */
export const SidebarGroups = ({ groups, lists }: { groups: Group[]; lists: List[] }) => {
  const byGroup = listsByGroup(lists);
  return (
    <SidebarSection title="Groups">
      <SidebarLink to={GROUPS_NAV.to} end>
        {GROUPS_NAV.label}
      </SidebarLink>
      {groups.map((g) => {
        const Icon = GROUP_ICON[g.type ?? 'friends'];
        return (
          <CollapsibleGroup key={g._id} label={g.name} icon={<Icon size={15} />} count={g.users.length}>
            <SidebarLink to={`/groups/${g._id}`} icon={<LayoutDashboard size={13} />} nested>
              Group page
            </SidebarLink>
            {(byGroup.get(g._id) ?? []).map((l) => (
              <ListLink key={l._id} list={l} />
            ))}
          </CollapsibleGroup>
        );
      })}
    </SidebarSection>
  );
};
