import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal, ActivityIndicator, TextInput } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface AddItemToListModalProps {
  visible: boolean;
  list: { _id: string; name: string } | null;
  title: string;
  isSubmitting: boolean;
  onChangeTitle: (text: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export const AddItemToListModal: React.FC<AddItemToListModalProps> = ({
  visible,
  list,
  title,
  isSubmitting,
  onChangeTitle,
  onCancel,
  onSubmit,
}) => {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={[styles.modalOverlay, { backgroundColor: theme.roles.scrim }]} onPress={onCancel}>
        <Pressable
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.lg,
            width: '90%',
            maxWidth: 400,
          }}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={{ marginBottom: theme.spacing.lg }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.xl,
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Add Item
            </Text>
            {list && (
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                to {list.name}
              </Text>
            )}
          </View>

          <TextInput
            value={title}
            onChangeText={onChangeTitle}
            placeholder="Enter item title"
            placeholderTextColor={theme.roles.textMuted}
            autoFocus
            onSubmitEditing={onSubmit}
            style={{
              padding: theme.spacing.md,
              backgroundColor: theme.roles.surface,
              borderRadius: theme.borderRadius.md,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.borderStrong,
              fontSize: theme.typography.fontSize.base,
              color: theme.roles.text,
              marginBottom: theme.spacing.lg,
            }}
          />

          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Pressable
              onPress={onCancel}
              style={{
                flex: 1,
                paddingVertical: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                alignItems: 'center',
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                }}
              >
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={onSubmit}
              disabled={!title.trim() || isSubmitting}
              style={{
                flex: 1,
                paddingVertical: theme.spacing.md,
                backgroundColor:
                  !title.trim() || isSubmitting ? theme.colors.neutral[300] : theme.roles.accent,
                borderRadius: theme.borderRadius.md,
                alignItems: 'center',
              }}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
              ) : (
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.roles.textOnAccent,
                  }}
                >
                  Add
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});
