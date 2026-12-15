import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Plus } from 'lucide-react-native';
import { FormField, useFieldBoxStyle } from './FormField';

interface InlineAddFieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onAdd: () => void;
  placeholder?: string;
  hint?: string;
}

/** Text box with a + button beside it, for adding items one at a time. */
export const InlineAddField: React.FC<InlineAddFieldProps> = ({ label, value, onChangeText, onAdd, placeholder, hint }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  const canAdd = value.trim().length > 0;
  return (
    <FormField label={label} hint={hint}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onAdd}
          returnKeyType="done"
          blurOnSubmit={false}
          placeholder={placeholder}
          placeholderTextColor={theme.roles.textMuted}
          style={{ ...box, flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}
        />
        <Pressable
          onPress={onAdd}
          disabled={!canAdd}
          accessibilityRole="button"
          accessibilityLabel={`Add ${label.toLowerCase()}`}
          style={{
            width: 48,
            borderRadius: theme.borderRadius.md,
            backgroundColor: theme.roles.accent,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: canAdd ? 1 : 0.5,
          }}
        >
          <Plus size={20} color={theme.roles.textOnAccent} />
        </Pressable>
      </View>
    </FormField>
  );
};
