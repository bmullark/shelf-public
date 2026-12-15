import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '@indy-kitty/ui-primitives';
import { X } from 'lucide-react-native';
import { FormSection, InlineAddField, useFieldBoxStyle } from '../form';
import { useListForm } from './ListFormContext';
import { TemplateSearchModal } from './TemplateSearchModal';

/** Step 2: add items one by one or from saved templates. Optional: lists can start empty. */
export const ListItemsStep: React.FC = () => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  const { items, newItemTitle, patch, dispatch } = useListForm();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <FormSection title="Items" description="Optional. You can always add more from the list later.">
      <InlineAddField
        label="Add an item"
        value={newItemTitle}
        onChangeText={(v) => patch({ newItemTitle: v })}
        onAdd={() => dispatch({ type: 'addItem', title: newItemTitle })}
        placeholder="e.g. Oat milk, Take the bins out"
      />
      <Button variant="secondary" fullWidth onPress={() => setSearchOpen(true)}>
        Find saved items
      </Button>

      {items.length > 0 && (
        <View style={{ gap: theme.spacing.sm }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textMuted }}>
            On this list ({items.length})
          </Text>
          {items.map((item) => (
            <View key={item.id} style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
              <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{item.title}</Text>
              {!item.isExisting && (
                <Pressable onPress={() => dispatch({ type: 'removeItem', id: item.id })} hitSlop={8} accessibilityLabel={`Remove ${item.title}`}>
                  <X size={18} color={theme.roles.textMuted} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}

      <TemplateSearchModal
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        onPick={(t) => {
          dispatch({ type: 'addItem', title: t.title, description: t.description, templateId: t._id });
          setSearchOpen(false);
        }}
      />
    </FormSection>
  );
};
