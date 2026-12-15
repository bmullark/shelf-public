import React from 'react';
import { View, Text, Pressable, ScrollView, Modal, StyleSheet } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { X } from 'lucide-react-native';
import type { List } from '@indy-kitty/shared';

interface ListPickerModalProps {
  visible: boolean;
  title: string;
  lists: List[];
  selectedId: string;
  onSelect: (listId: string) => void;
  onClose: () => void;
  /** Adds a "+ Create new list" row at the top. */
  onCreateNew?: () => void;
}

/** Simple grouped-by-type list picker with a "None" option. Reusable across
 *  task forms wherever a single list needs to be chosen. */
export const ListPickerModal: React.FC<ListPickerModalProps> = ({
  visible,
  title,
  lists,
  selectedId,
  onSelect,
  onClose,
  onCreateNew,
}) => {
  const theme = useTheme();

  const groupedLists = lists.reduce((acc, list) => {
    const type = list.type || 'Other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(list);
    return acc;
  }, {} as Record<string, List[]>);
  const sortedTypes = Object.keys(groupedLists).sort();

  const rowBorder = { borderBottomColor: theme.colors.neutral[200] };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.roles.scrim }]}>
        <View style={[styles.content, { backgroundColor: theme.roles.bg }]}>
          <View style={[styles.header, { borderBottomColor: theme.colors.neutral[200] }]}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
              }}
            >
              {title}
            </Text>
            <Pressable onPress={onClose}>
              <X size={24} color={theme.roles.textMuted} />
            </Pressable>
          </View>

          <ScrollView style={styles.list}>
            {onCreateNew && (
              <Pressable
                onPress={() => {
                  onClose();
                  onCreateNew();
                }}
                style={[styles.item, rowBorder]}
              >
                <Text style={{ color: theme.roles.accentText }}>+ Create new list</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                onSelect('');
                onClose();
              }}
              style={[styles.item, rowBorder]}
            >
              <Text style={{ color: theme.roles.textMuted }}>None</Text>
              {selectedId === '' && <Text style={{ color: theme.roles.accentText }}>✓</Text>}
            </Pressable>

            {sortedTypes.map((type) => (
              <View key={type}>
                <View style={[styles.groupHeader, { backgroundColor: theme.roles.surface }]}>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.xs,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.textMuted,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                    }}
                  >
                    {type}
                  </Text>
                </View>
                {groupedLists[type].map((list) => (
                  <Pressable
                    key={list._id}
                    onPress={() => {
                      onSelect(list._id);
                      onClose();
                    }}
                    style={[styles.item, styles.groupedItem, rowBorder]}
                  >
                    <Text style={{ color: theme.roles.text }}>{list.name}</Text>
                    {selectedId === list._id && <Text style={{ color: theme.roles.accentText }}>✓</Text>}
                  </Pressable>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  content: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  list: {
    maxHeight: 400,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  groupedItem: {
    paddingLeft: 32,
  },
  groupHeader: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
});
