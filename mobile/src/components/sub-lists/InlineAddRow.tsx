import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';

interface InlineAddRowProps {
  placeholder: string;
  /** Label for the + button; the field reads "New item: …". */
  accessibilityLabel: string;
  /** Resolves when added (the field clears, ready for the next one); rejects to keep the text. */
  onAdd: (title: string) => Promise<void>;
}

/** "+ Add …" as the last row of a card: type and press return. */
export const InlineAddRow: React.FC<InlineAddRowProps> = ({ placeholder, accessibilityLabel, onAdd }) => {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const add = async () => {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onAdd(trimmed);
      setTitle('');
    } catch {
      // Not added: keep the text so it can be retried.
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xs }}>
      <Pressable onPress={add} hitSlop={8} accessibilityLabel={accessibilityLabel} disabled={!title.trim()}>
        <Plus size={18} color={theme.roles.accentText} />
      </Pressable>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder={placeholder}
        placeholderTextColor={theme.roles.textSubtle}
        returnKeyType="done"
        blurOnSubmit={false}
        onSubmitEditing={add}
        editable={!saving}
        accessibilityLabel={`New item: ${placeholder}`}
        style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.text, paddingVertical: theme.spacing.xs }}
      />
    </View>
  );
};
