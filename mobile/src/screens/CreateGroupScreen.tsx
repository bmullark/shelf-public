import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useCreateGroupMutation,
  type GroupType,
} from '@indy-kitty/shared';
import { X, Check, Home, Users, Briefcase, Heart } from 'lucide-react-native';

type GroupTypeOption = {
  type: GroupType;
  label: string;
  icon: React.JSX.Element;
  description: string;
};

export const CreateGroupScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [createGroup, { isLoading }] = useCreateGroupMutation();

  const [name, setName] = useState('');
  const [selectedType, setSelectedType] = useState<GroupType>('household');

  const groupTypes: GroupTypeOption[] = [
    {
      type: 'household',
      label: 'Household',
      icon: <Home size={24} color={theme.roles.accentText} />,
      description: 'Housemates and flatmates',
    },
    {
      type: 'family',
      label: 'Family',
      icon: <Heart size={24} color={theme.roles.accentText} />,
      description: 'Parents manage the family schedule',
    },
    {
      type: 'friends',
      label: 'Friends',
      icon: <Users size={24} color={theme.roles.accentText} />,
      description: 'Friend groups and social circles',
    },
    {
      type: 'organisation',
      label: 'Organization',
      icon: <Briefcase size={24} color={theme.roles.accentText} />,
      description: 'Work teams and organizations',
    },
  ];

  const handleCreate = async () => {
    if (!name.trim()) {
      showDialog('Error', 'Please enter a group name');
      return;
    }

    try {
      await createGroup({
        name: name.trim(),
        type: selectedType,
        users: [],
        admins: [],
      }).unwrap();

      showDialog('Success', 'Group created successfully!');
      navigation.goBack();
    } catch (err) {
      console.error('Failed to create group:', err);
      showDialog('Error', 'Failed to create group. Please try again.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          paddingTop: insets.top + theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.colors.neutral[200],
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable onPress={() => navigation.goBack()}>
            <X size={24} color={theme.roles.textMuted} />
          </Pressable>
          <Text
            style={{
              fontSize: theme.typography.fontSize.xl,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
            }}
          >
            Create New Group
          </Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        {/* Group Name */}
        <View style={{ marginBottom: theme.spacing.xl }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
              marginBottom: theme.spacing.sm,
            }}
          >
            Group Name
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Enter group name"
            placeholderTextColor={theme.roles.textMuted}
            style={{
              padding: theme.spacing.md,
              backgroundColor: theme.roles.bg,
              borderRadius: theme.borderRadius.md,
              fontSize: theme.typography.fontSize.base,
              color: theme.roles.text,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.borderStrong,
            }}
          />
        </View>

        {/* Group Type */}
        <View style={{ marginBottom: theme.spacing.xl }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
              marginBottom: theme.spacing.md,
            }}
          >
            Group Type
          </Text>
          <View style={{ gap: theme.spacing.md }}>
            {groupTypes.map((option) => (
              <Pressable
                key={option.type}
                onPress={() => setSelectedType(option.type)}
                style={{
                  padding: theme.spacing.md,
                  backgroundColor: theme.roles.bg,
                  borderRadius: theme.borderRadius.md,
                  borderWidth: theme.shape.borderWidthStrong,
                  borderColor:
                    selectedType === option.type ? theme.roles.accent : theme.roles.borderStrong,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.md,
                }}
              >
                {option.icon}
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.base,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.text,
                      marginBottom: 2,
                    }}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.xs,
                      color: theme.roles.textMuted,
                    }}
                  >
                    {option.description}
                  </Text>
                </View>
                {selectedType === option.type && (
                  <Check size={20} color={theme.roles.accentText} />
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {/* Info Box */}
        <View
          style={{
            padding: theme.spacing.md,
            backgroundColor: theme.roles.accentSoft,
            borderRadius: theme.borderRadius.md,
            borderLeftWidth: 4,
            borderLeftColor: theme.roles.accent,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.textMuted,
              lineHeight: 20,
            }}
          >
            After creating your group, you can invite members and assign lists and tasks to share with the group.
          </Text>
        </View>
      </ScrollView>

      {/* Create Button */}
      <View
        style={{
          padding: theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderTopWidth: theme.shape.borderWidth,
          borderTopColor: theme.roles.borderStrong,
        }}
      >
        <Pressable
          onPress={handleCreate}
          disabled={isLoading || !name.trim()}
          style={{
            paddingVertical: theme.spacing.md,
            paddingHorizontal: theme.spacing.xl,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
            opacity: isLoading || !name.trim() ? 0.5 : 1,
          }}
        >
          {isLoading ? (
            <ActivityIndicator color={theme.roles.textOnAccent} />
          ) : (
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textOnAccent,
              }}
            >
              Create Group
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
