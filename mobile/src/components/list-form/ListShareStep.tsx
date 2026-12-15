import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { User } from '@indy-kitty/shared';
import { FormSection, OptionRow } from '../form';
import { useListForm } from './ListFormContext';
import { ItemAssignmentCard } from './ItemAssignmentCard';
import { ListTimingSection } from './ListTimingSection';

/** Last page: optional deadline and weekly target, keep it personal or share with a group, then
 *  optionally say who does what. */
export const ListShareStep: React.FC = () => {
  const theme = useTheme();
  const { groupId, groups, items, patch, dispatch } = useListForm();
  const group = groups.find((g) => g._id === groupId);
  const members = (Array.isArray(group?.users) ? group.users : []).filter((u): u is User => typeof u === 'object');

  return (
    <>
      <ListTimingSection />
      <FormSection title="Who's it for?" description="Sharing with a group lets everyone in it see and tick off items.">
        <View style={{ gap: theme.spacing.sm }}>
          <OptionRow label="Just me" selected={groupId === null} onPress={() => patch({ groupId: null })} />
          {groups.map((g) => (
            <OptionRow key={g._id} label={g.name} selected={groupId === g._id} onPress={() => patch({ groupId: g._id })} />
          ))}
        </View>
      </FormSection>

      {group && items.length > 0 && (
        <FormSection title="Who does what" description="Optional. Leave items unassigned for whoever gets to them first.">
          <View style={{ gap: theme.spacing.sm }}>
            {items.map((item) => (
              <ItemAssignmentCard
                key={item.id}
                item={item}
                members={members}
                onToggleMandatory={() => dispatch({ type: 'toggleMandatory', id: item.id })}
                onToggleMember={(userId) => dispatch({ type: 'toggleAssignee', id: item.id, userId })}
              />
            ))}
          </View>
        </FormSection>
      )}
    </>
  );
};
