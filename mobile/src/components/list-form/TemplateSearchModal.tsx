import React, { useState } from 'react';
import { Text, Pressable, ScrollView, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet } from '@indy-kitty/ui-primitives';
import { useSearchItemTemplatesQuery, type ItemTemplate } from '@indy-kitty/shared';
import { TextField } from '../form';

interface TemplateSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onPick: (template: ItemTemplate) => void;
}

/** Bottom sheet to find a saved item template and add it to the list. */
export const TemplateSearchModal: React.FC<TemplateSearchModalProps> = ({ visible, onClose, onPick }) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const { data } = useSearchItemTemplatesQuery({ query, limit: 20 }, { skip: query.length < 2 });

  const pick = (template: ItemTemplate) => {
    onPick(template);
    setQuery('');
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Find saved items">
      <View style={{ gap: theme.spacing.md }}>
        <TextField label="Search" value={query} onChangeText={setQuery} placeholder="Type at least 2 letters" autoFocus />
        <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
          {(data?.templates ?? []).map((t) => (
            <Pressable
              key={t._id}
              onPress={() => pick(t)}
              accessibilityRole="button"
              style={{ paddingVertical: theme.spacing.md, borderBottomWidth: theme.shape.borderWidth, borderBottomColor: theme.roles.border }}
            >
              <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
                {t.title}
              </Text>
              {t.description ? (
                <Text style={{ marginTop: 2, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{t.description}</Text>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </BottomSheet>
  );
};
