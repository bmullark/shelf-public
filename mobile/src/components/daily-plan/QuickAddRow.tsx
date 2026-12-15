import React from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Plus } from 'lucide-react-native';

interface QuickAddRowProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isAdding: boolean;
}

/** "Quick Add" — a title-only task straight onto the day's plan. */
export const QuickAddRow: React.FC<QuickAddRowProps> = ({ value, onChange, onSubmit, isAdding }) => {
  const theme = useTheme();
  const disabled = !value.trim() || isAdding;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text, marginBottom: theme.spacing.md }}>
        Quick Add
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder="Add a quick task..."
          placeholderTextColor={theme.roles.textMuted}
          onSubmitEditing={onSubmit}
          style={{
            flex: 1,
            padding: theme.spacing.md,
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.md,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.text,
          }}
        />
        <Pressable
          onPress={onSubmit}
          disabled={disabled}
          style={{
            paddingHorizontal: theme.spacing.lg,
            backgroundColor: disabled ? theme.colors.neutral[300] : theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {isAdding ? <ActivityIndicator size="small" color={theme.roles.textOnAccent} /> : <Plus size={20} color={theme.roles.textOnAccent} />}
        </Pressable>
      </View>
    </View>
  );
};
