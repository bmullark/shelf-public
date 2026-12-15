import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Plus, X, Check } from 'lucide-react-native';
import { filterMuscleSuggestions, canAddMuscleGroup, addMuscleGroup } from './muscleGroupSelectUtils';

interface MuscleGroupSelectProps {
  /** Distinct muscle groups already present in the exercise bank, used as suggestions. */
  options: string[];
  /** Currently selected muscle groups. */
  value: string[];
  onChange: (next: string[]) => void;
}

/**
 * Searchable multi-select for muscle groups. Surfaces the existing muscle groups
 * from the exercise bank so users pick a canonical value instead of free-typing
 * (which produced duplicates/typos that broke later filtering). A brand-new value
 * can still be added when nothing matches, but only deliberately.
 */
export const MuscleGroupSelect: React.FC<MuscleGroupSelectProps> = ({ options, value, onChange }) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');

  const suggestions = useMemo(
    () => filterMuscleSuggestions(options, value, query),
    [options, value, query],
  );

  const trimmed = query.trim();
  const canAddNew = canAddMuscleGroup(options, value, query);

  const add = (group: string) => {
    onChange(addMuscleGroup(value, group));
    setQuery('');
  };

  const remove = (group: string) => {
    onChange(value.filter((v) => v !== group));
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      {/* Selected chips */}
      {value.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {value.map((group) => (
            <Pressable
              key={group}
              onPress={() => remove(group)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingVertical: 4,
                paddingHorizontal: theme.spacing.sm,
                borderRadius: theme.borderRadius.full,
                backgroundColor: theme.roles.accentSoft,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.accentText,
                  fontFamily: theme.typography.fontFamily.medium,
                  textTransform: 'capitalize',
                }}
              >
                {group}
              </Text>
              <X size={14} color={theme.roles.accentText} />
            </Pressable>
          ))}
        </View>
      )}

      {/* Search / add input */}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search muscle groups"
        placeholderTextColor={theme.roles.textMuted}
        autoCapitalize="none"
        onSubmitEditing={() => canAddNew && add(trimmed)}
        style={{
          padding: theme.spacing.md,
          backgroundColor: theme.roles.surface,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.borderStrong,
          fontSize: theme.typography.fontSize.base,
          color: theme.roles.text,
        }}
      />

      {/* Suggestions + add-new */}
      {(suggestions.length > 0 || canAddNew) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {suggestions.map((option) => (
            <Pressable
              key={option}
              onPress={() => add(option)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingVertical: 6,
                paddingHorizontal: theme.spacing.sm,
                borderRadius: theme.borderRadius.full,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                backgroundColor: theme.roles.surface,
              }}
            >
              <Check size={14} color={theme.roles.textMuted} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.text,
                  textTransform: 'capitalize',
                }}
              >
                {option}
              </Text>
            </Pressable>
          ))}
          {canAddNew && (
            <Pressable
              onPress={() => add(trimmed)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingVertical: 6,
                paddingHorizontal: theme.spacing.sm,
                borderRadius: theme.borderRadius.full,
                borderWidth: theme.shape.borderWidth,
                borderStyle: 'dashed',
                borderColor: theme.roles.accent,
                backgroundColor: theme.roles.bg,
              }}
            >
              <Plus size={14} color={theme.roles.accentText} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.accentText,
                  fontFamily: theme.typography.fontFamily.medium,
                }}
              >
                Add “{trimmed}”
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};
