import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { showDialog, DialogHost } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetItemTemplatesByCategoryQuery,
  useSearchItemTemplatesQuery,
  useCreateTaskMutation,
  type ItemTemplate,
  type ItemCategory,
} from '@indy-kitty/shared';
import { ChevronLeft, Search, X, Dumbbell, ShoppingCart, Home, Briefcase, Package, type LucideIcon } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'TemplateBank'>;

const categoryIcons: Record<ItemCategory, LucideIcon> = {
  exercise: Dumbbell,
  chore: Home,
  'shopping-item': ShoppingCart,
  'project-task': Briefcase,
  general: Package,
};

const categoryLabels: Record<ItemCategory, string> = {
  exercise: 'Exercise',
  chore: 'Household Chores',
  'shopping-item': 'Shopping Items',
  'project-task': 'Project Tasks',
  general: 'General',
};

export const TemplateBankScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | ''>('');
  const [selectedTemplate, setSelectedTemplate] = useState<ItemTemplate | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const { data: categoriesData, isLoading: isLoadingCategories } = useGetItemTemplatesByCategoryQuery();
  const { data: searchData, isLoading: isSearching } = useSearchItemTemplatesQuery(
    { query: searchQuery, category: selectedCategory || undefined, limit: 20 },
    { skip: !searchQuery }
  );
  const [createTask, { isLoading: isCreating }] = useCreateTaskMutation();

  const handleTemplatePress = (template: ItemTemplate) => {
    setSelectedTemplate(template);
    setShowTemplateModal(true);
  };

  const handleCreateFromTemplate = async () => {
    if (!selectedTemplate) return;

    try {
      await createTask({
        title: selectedTemplate.title,
        description: selectedTemplate.description,
        templateRef: selectedTemplate._id,
      }).unwrap();
      setShowTemplateModal(false);
      setSelectedTemplate(null);
      showDialog('Success', 'Task created from template', [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (err) {
      console.error('Failed to create task:', err);
      showDialog('Error', 'Failed to create task from template');
    }
  };

  const categories = categoriesData?.categories || {};
  const searchResults = searchData?.templates || [];

  const renderTemplateCard = (template: ItemTemplate) => {
    const Icon = categoryIcons[template.category];
    return (
      <Pressable
        key={template._id}
        onPress={() => handleTemplatePress(template)}
        style={{
          padding: theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderRadius: theme.borderRadius.lg,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.borderStrong,
          marginBottom: theme.spacing.md,
          ...theme.shadows.sm,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md }}>
          <View
            style={{
              padding: theme.spacing.md,
              backgroundColor: theme.roles.accentSoft,
              borderRadius: theme.borderRadius.md,
            }}
          >
            <Icon size={24} color={theme.roles.accentText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              {template.title}
            </Text>
            {template.description && (
              <Text
                numberOfLines={2}
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.textMuted,
                  marginBottom: theme.spacing.xs,
                }}
              >
                {template.description}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: theme.spacing.xs, flexWrap: 'wrap' }}>
              <View
                style={{
                  paddingVertical: 2,
                  paddingHorizontal: theme.spacing.sm,
                  backgroundColor: theme.colors.neutral[200],
                  borderRadius: theme.borderRadius.full,
                }}
              >
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.xs,
                    color: theme.roles.textMuted,
                  }}
                >
                  {categoryLabels[template.category]}
                </Text>
              </View>
              {template.usageCount > 0 && (
                <View
                  style={{
                    paddingVertical: 2,
                    paddingHorizontal: theme.spacing.sm,
                    backgroundColor: theme.roles.accentSoft,
                    borderRadius: theme.borderRadius.full,
                  }}
                >
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.xs,
                      color: theme.roles.accentText,
                    }}
                  >
                    Used {template.usageCount}x
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    );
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
        <Pressable onPress={() => navigation.goBack()} style={{ marginBottom: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <ChevronLeft size={20} color={theme.roles.accentText} />
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
              Back
            </Text>
          </View>
        </Pressable>
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
            marginBottom: theme.spacing.md,
          }}
        >
          Template Bank
        </Text>

        {/* Search Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.md,
            paddingHorizontal: theme.spacing.md,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
          }}
        >
          <Search size={20} color={theme.roles.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search templates..."
            placeholderTextColor={theme.roles.textMuted}
            style={{
              flex: 1,
              padding: theme.spacing.md,
              fontSize: theme.typography.fontSize.base,
              color: theme.roles.text,
            }}
          />
          {searchQuery !== '' && (
            <Pressable onPress={() => setSearchQuery('')}>
              <X size={20} color={theme.roles.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: theme.spacing.md }}
          contentContainerStyle={{ gap: theme.spacing.sm }}
        >
          <Pressable
            onPress={() => setSelectedCategory('')}
            style={{
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              backgroundColor: selectedCategory === '' ? theme.roles.accent : theme.roles.surface,
              borderRadius: theme.borderRadius.full,
              borderWidth: theme.shape.borderWidth,
              borderColor: selectedCategory === '' ? theme.roles.accent : theme.roles.borderStrong,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: selectedCategory === '' ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              All
            </Text>
          </Pressable>
          {(Object.keys(categoryLabels) as ItemCategory[]).map((category) => (
            <Pressable
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={{
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                backgroundColor:
                  selectedCategory === category ? theme.roles.accent : theme.roles.surface,
                borderRadius: theme.borderRadius.full,
                borderWidth: theme.shape.borderWidth,
                borderColor: selectedCategory === category ? theme.roles.accent : theme.roles.borderStrong,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: selectedCategory === category ? theme.roles.textOnAccent : theme.roles.text,
                }}
              >
                {categoryLabels[category]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        {/* Household setup wizard promo */}
        {!searchQuery && !selectedCategory && (
          <Pressable
            onPress={() => navigation.navigate('HouseholdWizard')}
            style={{
              padding: theme.spacing.lg,
              backgroundColor: theme.roles.accent,
              borderRadius: theme.borderRadius.lg,
              marginBottom: theme.spacing.lg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              ...theme.shadows.sm,
            }}
          >
            <Home size={32} color={theme.roles.textOnAccent} />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: theme.typography.fontFamily.bold,
                  fontSize: theme.typography.fontSize.lg,
                  color: theme.roles.textOnAccent,
                  marginBottom: 2,
                }}
              >
                Set up household chores
              </Text>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.textOnAccent,
                  opacity: 0.85,
                }}
              >
                3-step wizard — pick rooms, share with housemates, generate a recurring chore list.
              </Text>
            </View>
          </Pressable>
        )}
        {isLoadingCategories || isSearching ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={theme.roles.accentText} />
          </View>
        ) : searchQuery ? (
          <View>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textMuted,
                marginBottom: theme.spacing.md,
              }}
            >
              {searchResults.length} results
            </Text>
            {searchResults.length === 0 ? (
              <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
                No templates found
              </Text>
            ) : (
              searchResults.map(renderTemplateCard)
            )}
          </View>
        ) : selectedCategory ? (
          <View>
            {categories[selectedCategory]?.length === 0 ? (
              <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
                No templates in this category
              </Text>
            ) : (
              categories[selectedCategory]?.map(renderTemplateCard)
            )}
          </View>
        ) : (
          <View>
            {(Object.entries(categories) as [ItemCategory, ItemTemplate[]][]).map(
              ([category, templates]) =>
                templates.length > 0 && (
                  <View key={category} style={{ marginBottom: theme.spacing.xl }}>
                    <Text
                      style={{
                        fontSize: theme.typography.fontSize.lg,
                        fontFamily: theme.typography.fontFamily.semibold,
                        color: theme.roles.text,
                        marginBottom: theme.spacing.md,
                      }}
                    >
                      {categoryLabels[category]}
                    </Text>
                    {templates.map(renderTemplateCard)}
                  </View>
                )
            )}
          </View>
        )}
      </ScrollView>

      {/* Template Detail Modal */}
      <Modal visible={showTemplateModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: theme.roles.scrim }]}>
          <View
            style={{
              backgroundColor: theme.roles.bg,
              borderTopLeftRadius: theme.borderRadius.lg,
              borderTopRightRadius: theme.borderRadius.lg,
              padding: theme.spacing.xl,
              maxHeight: '80%',
            }}
          >
            {selectedTemplate && (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.lg }}>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.xl,
                      fontFamily: theme.typography.fontFamily.bold,
                      color: theme.roles.text,
                      flex: 1,
                    }}
                  >
                    {selectedTemplate.title}
                  </Text>
                  <Pressable onPress={() => setShowTemplateModal(false)}>
                    <X size={24} color={theme.roles.text} />
                  </Pressable>
                </View>

                <ScrollView style={{ maxHeight: 300 }}>
                  {selectedTemplate.description && (
                    <View style={{ marginBottom: theme.spacing.lg }}>
                      <Text
                        style={{
                          fontSize: theme.typography.fontSize.sm,
                          fontFamily: theme.typography.fontFamily.semibold,
                          color: theme.roles.text,
                          marginBottom: theme.spacing.xs,
                        }}
                      >
                        Description
                      </Text>
                      <Text
                        style={{
                          fontSize: theme.typography.fontSize.base,
                          color: theme.roles.textMuted,
                          lineHeight: 24,
                        }}
                      >
                        {selectedTemplate.description}
                      </Text>
                    </View>
                  )}

                  <View style={{ marginBottom: theme.spacing.lg }}>
                    <Text
                      style={{
                        fontSize: theme.typography.fontSize.sm,
                        fontFamily: theme.typography.fontFamily.semibold,
                        color: theme.roles.text,
                        marginBottom: theme.spacing.xs,
                      }}
                    >
                      Category
                    </Text>
                    <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
                      {categoryLabels[selectedTemplate.category]}
                    </Text>
                  </View>

                  {selectedTemplate.tags.length > 0 && (
                    <View style={{ marginBottom: theme.spacing.lg }}>
                      <Text
                        style={{
                          fontSize: theme.typography.fontSize.sm,
                          fontFamily: theme.typography.fontFamily.semibold,
                          color: theme.roles.text,
                          marginBottom: theme.spacing.xs,
                        }}
                      >
                        Tags
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                        {selectedTemplate.tags.map((tag) => (
                          <View
                            key={tag}
                            style={{
                              paddingVertical: theme.spacing.xs,
                              paddingHorizontal: theme.spacing.sm,
                              backgroundColor: theme.colors.neutral[200],
                              borderRadius: theme.borderRadius.full,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: theme.typography.fontSize.xs,
                                color: theme.roles.textMuted,
                              }}
                            >
                              {tag}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </ScrollView>

                <Pressable
                  onPress={handleCreateFromTemplate}
                  disabled={isCreating}
                  style={{
                    marginTop: theme.spacing.lg,
                    paddingVertical: theme.spacing.md,
                    backgroundColor: isCreating ? theme.colors.neutral[300] : theme.roles.accent,
                    borderRadius: theme.borderRadius.md,
                    alignItems: 'center',
                  }}
                >
                  {isCreating ? (
                    <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
                  ) : (
                    <Text
                      style={{
                        fontSize: theme.typography.fontSize.base,
                        fontFamily: theme.typography.fontFamily.semibold,
                        color: theme.roles.textOnAccent,
                      }}
                    >
                      Create Task from Template
                    </Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </View>
        {/* Dialogs raised while this is open draw inside it (iOS can't show them over it otherwise). */}
        {showTemplateModal && <DialogHost />}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
});
