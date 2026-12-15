import React, { useEffect, useMemo, useState } from 'react';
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
  useGetListTemplateQuery,
  useGetContactsQuery,
  useSearchUsersQuery,
  useCreateFromTemplateMutation,
  useCreateTaskMutation,
  type ListTemplateTask,
  type RecurrenceType,
  type User,
} from '@indy-kitty/shared';
import {
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Search,
  Home,
  BedDouble,
  ShowerHead,
  Toilet,
  ChefHat,
  Sofa,
  Utensils,
  LayoutList,
  type LucideIcon,
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'HouseholdWizard'>;

type WizardStep = 'sharing' | 'rooms' | 'tasks';

type TaskCustomization = {
  effort?: number;
  recurrence?: RecurrenceType;
};

type CustomChore = {
  id: string;
  title: string;
  effort: number;
  recurrence: NonNullable<RecurrenceType>;
  room: string; // room key, custom room name, or '' for General
};

const TEMPLATE_TYPE = 'household-chores';

const ROOM_ICON_MAP: Record<string, LucideIcon> = {
  bedroom: BedDouble,
  bathroom: ShowerHead,
  toilet: Toilet,
  kitchen: ChefHat,
  living_room: Sofa,
  dining_room: Utensils,
};

const getRoomIcon = (roomKey: string): LucideIcon => ROOM_ICON_MAP[roomKey] ?? Home;

const recurrenceOptions: { value: NonNullable<RecurrenceType>; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'every-other-day', label: 'Every other day' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'bi-weekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'bi-annually', label: 'Twice a year' },
  { value: 'annually', label: 'Yearly' },
];

const recurrenceLabel = (value: RecurrenceType) =>
  recurrenceOptions.find((opt) => opt.value === value)?.label ?? '—';

const STEPS: { key: WizardStep; title: string; subtitle: string }[] = [
  { key: 'sharing', title: 'Share', subtitle: 'Who lives here?' },
  { key: 'rooms', title: 'Rooms', subtitle: 'Map your home' },
  { key: 'tasks', title: 'Tasks', subtitle: 'Pick the chores' },
];

export const HouseholdWizardScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  const { data: templateData, isLoading: templateLoading } = useGetListTemplateQuery(TEMPLATE_TYPE);
  const { data: contactsData } = useGetContactsQuery();
  const [createFromTemplate, { isLoading: isCreating }] = useCreateFromTemplateMutation();
  const [createTask] = useCreateTaskMutation();

  const [step, setStep] = useState<WizardStep>('sharing');
  const [listName, setListName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [roomCounts, setRoomCounts] = useState<Record<string, number>>({});
  const [customRooms, setCustomRooms] = useState<Array<{ name: string; count: number }>>([]);
  const [newCustomRoom, setNewCustomRoom] = useState('');
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [taskCustomizations, setTaskCustomizations] = useState<Record<string, TaskCustomization>>({});
  const [expandedTaskKey, setExpandedTaskKey] = useState<string | null>(null);
  const [recurrencePickerKey, setRecurrencePickerKey] = useState<string | null>(null);
  const [customChores, setCustomChores] = useState<CustomChore[]>([]);
  const [showNewChoreForm, setShowNewChoreForm] = useState(false);
  const [newChoreName, setNewChoreName] = useState('');
  const [newChoreEffort, setNewChoreEffort] = useState(30);
  const [newChoreRecurrence, setNewChoreRecurrence] = useState<NonNullable<RecurrenceType>>('weekly');
  const [newChoreRoom, setNewChoreRoom] = useState('');
  const [showNewChoreRecurrencePicker, setShowNewChoreRecurrencePicker] = useState(false);
  const [showNewChoreRoomPicker, setShowNewChoreRoomPicker] = useState(false);

  const { data: searchData } = useSearchUsersQuery(searchQuery, {
    skip: searchQuery.length < 3,
  });

  const template = templateData?.template;
  const contacts: User[] = contactsData?.contacts ?? [];

  // Initialise room counts from template defaults
  useEffect(() => {
    if (template && Object.keys(roomCounts).length === 0) {
      const defaults: Record<string, number> = {};
      template.rooms.forEach((room) => {
        defaults[room.key] = room.defaultCount;
      });
      setRoomCounts(defaults);
    }
  }, [template, roomCounts]);

  // Default-select every suggested task on first load
  useEffect(() => {
    if (template && selectedTasks.size === 0) {
      setSelectedTasks(new Set(template.suggestedTasks.map((t) => t.key)));
    }
  }, [template, selectedTasks.size]);

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const toggleContact = (userId: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const adjustRoom = (roomKey: string, delta: number) => {
    setRoomCounts((prev) => ({
      ...prev,
      [roomKey]: Math.max(0, (prev[roomKey] ?? 0) + delta),
    }));
  };

  const adjustCustomRoom = (index: number, delta: number) => {
    setCustomRooms((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], count: Math.max(0, next[index].count + delta) };
      return next.filter((r) => r.count > 0);
    });
  };

  const addCustomRoom = () => {
    const name = newCustomRoom.trim();
    if (!name) return;
    setCustomRooms((prev) => [...prev, { name, count: 1 }]);
    setNewCustomRoom('');
  };

  const toggleTask = (taskKey: string) => {
    setSelectedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(taskKey)) next.delete(taskKey);
      else next.add(taskKey);
      return next;
    });
  };

  const customizeTask = (
    taskKey: string,
    field: 'effort' | 'recurrence',
    value: number | RecurrenceType,
  ) => {
    setTaskCustomizations((prev) => ({
      ...prev,
      [taskKey]: { ...prev[taskKey], [field]: value },
    }));
  };

  const taskEffort = (task: ListTemplateTask) =>
    taskCustomizations[task.key]?.effort ?? task.effort;
  const taskRecurrence = (task: ListTemplateTask) =>
    taskCustomizations[task.key]?.recurrence ?? task.recurrence;

  const canGoNext = () => {
    switch (step) {
      case 'sharing':
        return true;
      case 'rooms': {
        const totalRooms =
          Object.values(roomCounts).reduce((a, b) => a + b, 0) +
          customRooms.reduce((a, r) => a + r.count, 0);
        return totalRooms > 0;
      }
      case 'tasks':
        return selectedTasks.size + customChores.length > 0;
    }
  };

  const handleNext = () => {
    if (stepIndex < STEPS.length - 1) setStep(STEPS[stepIndex + 1].key);
  };

  const handleBack = () => {
    if (stepIndex > 0) setStep(STEPS[stepIndex - 1].key);
  };

  const handleSubmit = async () => {
    if (!template || (selectedTasks.size === 0 && customChores.length === 0)) return;
    try {
      const result = await createFromTemplate({
        templateType: TEMPLATE_TYPE,
        name: listName.trim() || undefined,
        sharedWith: selectedContactIds,
        rooms: roomCounts,
        selectedTasks: Array.from(selectedTasks),
        taskCustomizations,
        customRooms: customRooms.filter((r) => r.count > 0),
      }).unwrap();

      await Promise.all(
        customChores.map((chore) =>
          createTask({
            title: chore.title,
            list: result.list._id,
            effort: chore.effort,
            recurrence: chore.recurrence,
          }).unwrap(),
        ),
      );

      navigation.replace('ListDetail', { listId: result.list._id });
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      showDialog('Could not create list', apiError.data?.error ?? 'Please try again.');
    }
  };

  const renderStepIndicator = () => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.md,
      }}
    >
      {STEPS.map((s, i) => {
        const isActive = i === stepIndex;
        const isComplete = i < stepIndex;
        return (
          <React.Fragment key={s.key}>
            <Pressable
              onPress={() => i <= stepIndex && setStep(s.key)}
              style={{ alignItems: 'center', flex: 0 }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor:
                    isActive || isComplete
                      ? theme.roles.accent
                      : theme.roles.surface,
                  borderWidth: theme.shape.borderWidthStrong,
                  borderColor: isActive
                    ? theme.roles.accent
                    : theme.roles.borderStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isComplete ? (
                  <Check size={16} color={theme.roles.textOnAccent} />
                ) : (
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.sm,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: isActive
                        ? theme.roles.textOnAccent
                        : theme.roles.textMuted,
                    }}
                  >
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.xs,
                  color: isActive
                    ? theme.roles.text
                    : theme.roles.textMuted,
                  marginTop: 4,
                }}
              >
                {s.title}
              </Text>
            </Pressable>
            {i < STEPS.length - 1 && (
              <View
                style={{
                  flex: 1,
                  height: 2,
                  marginHorizontal: theme.spacing.sm,
                  marginBottom: 16,
                  backgroundColor:
                    i < stepIndex
                      ? theme.roles.accent
                      : theme.roles.borderStrong,
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );

  const renderSharingStep = () => {
    const searchHits = (searchData?.users ?? []).filter(
      (u) => !contacts.some((c) => c._id === u._id),
    );

    return (
      <View style={{ gap: theme.spacing.lg }}>
        <View>
          <Text style={[styles.label, { color: theme.roles.textMuted }]}>
            List name (optional)
          </Text>
          <TextInput
            value={listName}
            onChangeText={setListName}
            placeholder="Household chores"
            placeholderTextColor={theme.roles.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.roles.bg,
                color: theme.roles.text,
                borderColor: theme.roles.borderStrong,
              },
            ]}
          />
        </View>

        <View>
          <Text style={[styles.label, { color: theme.roles.textMuted }]}>
            Add housemates by email
          </Text>
          <View
            style={[
              styles.input,
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                backgroundColor: theme.roles.bg,
                borderColor: theme.roles.borderStrong,
              },
            ]}
          >
            <Search size={16} color={theme.roles.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="someone@example.com"
              placeholderTextColor={theme.roles.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={{ flex: 1, color: theme.roles.text, padding: 0 }}
            />
          </View>
          {searchQuery.length >= 3 && searchHits.length === 0 && (
            <Text
              style={{
                fontSize: theme.typography.fontSize.xs,
                color: theme.roles.textMuted,
                marginTop: theme.spacing.xs,
              }}
            >
              No matching users.
            </Text>
          )}
          {searchHits.length > 0 && (
            <View style={{ marginTop: theme.spacing.sm, gap: theme.spacing.xs }}>
              {searchHits.map((user) => renderContactRow(user, true))}
            </View>
          )}
        </View>

        {contacts.length > 0 && (
          <View>
            <Text style={[styles.label, { color: theme.roles.textMuted }]}>
              Your contacts
            </Text>
            <View style={{ gap: theme.spacing.xs }}>
              {contacts.map((c) => renderContactRow(c, false))}
            </View>
          </View>
        )}

        {selectedContactIds.length > 0 && (
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.accentText,
              fontFamily: theme.typography.fontFamily.semibold,
            }}
          >
            {selectedContactIds.length} housemate
            {selectedContactIds.length === 1 ? '' : 's'} added
          </Text>
        )}
      </View>
    );
  };

  const renderContactRow = (user: User, fromSearch: boolean) => {
    const isSelected = selectedContactIds.includes(user._id);
    return (
      <Pressable
        key={user._id}
        onPress={() => toggleContact(user._id)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          padding: theme.spacing.md,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: isSelected
            ? theme.roles.accent
            : theme.roles.borderStrong,
          backgroundColor: isSelected
            ? theme.roles.accentSoft ?? theme.roles.bg
            : theme.roles.bg,
        }}
      >
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            borderWidth: theme.shape.borderWidthStrong,
            borderColor: isSelected
              ? theme.roles.accent
              : theme.roles.borderStrong,
            backgroundColor: isSelected ? theme.roles.accent : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isSelected && <Check size={12} color={theme.roles.textOnAccent} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: theme.typography.fontFamily.semibold,
              fontSize: theme.typography.fontSize.base,
              color: theme.roles.text,
            }}
          >
            {user.name}
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.xs,
              color: theme.roles.textMuted,
            }}
          >
            {user.email}
          </Text>
        </View>
        {fromSearch && !isSelected && (
          <Text
            style={{
              fontSize: theme.typography.fontSize.xs,
              color: theme.roles.accentText,
            }}
          >
            Tap to add
          </Text>
        )}
      </Pressable>
    );
  };

  const renderRoomCounter = (
    iconNode: React.ReactNode,
    name: string,
    count: number,
    onMinus: () => void,
    onPlus: () => void,
  ) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: theme.spacing.md,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.borderStrong,
      }}
    >
      <View style={{ marginRight: theme.spacing.md }}>{iconNode}</View>
      <Text
        style={{
          flex: 1,
          fontSize: theme.typography.fontSize.base,
          color: theme.roles.text,
        }}
      >
        {name}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
        <Pressable
          onPress={onMinus}
          disabled={count <= 0}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: theme.roles.surface,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: count <= 0 ? 0.4 : 1,
          }}
        >
          <Minus size={16} color={theme.roles.text} />
        </Pressable>
        <Text
          style={{
            minWidth: 24,
            textAlign: 'center',
            fontSize: theme.typography.fontSize.lg,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          {count}
        </Text>
        <Pressable
          onPress={onPlus}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: theme.roles.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Plus size={16} color={theme.roles.textOnAccent} />
        </Pressable>
      </View>
    </View>
  );

  const renderRoomsStep = () => (
    <View style={{ gap: theme.spacing.lg }}>
      <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>
        Adjust the count for each room — chores will be created per instance.
      </Text>

      <View style={{ gap: theme.spacing.sm }}>
        {template?.rooms.map((room) => {
          const RoomIcon = getRoomIcon(room.key);
          return (
            <React.Fragment key={room.key}>
              {renderRoomCounter(
                <RoomIcon size={22} color={theme.roles.text} />,
                room.name,
                roomCounts[room.key] ?? 0,
                () => adjustRoom(room.key, -1),
                () => adjustRoom(room.key, 1),
              )}
            </React.Fragment>
          );
        })}
      </View>

      {customRooms.length > 0 && (
        <View style={{ gap: theme.spacing.sm }}>
          <Text style={[styles.label, { color: theme.roles.textMuted }]}>
            Custom rooms
          </Text>
          {customRooms.map((room, i) => (
            <View key={`${room.name}-${i}`}>
              {renderRoomCounter(
                <Home size={22} color={theme.roles.text} />,
                room.name,
                room.count,
                () => adjustCustomRoom(i, -1),
                () => adjustCustomRoom(i, 1),
              )}
            </View>
          ))}
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <TextInput
          value={newCustomRoom}
          onChangeText={setNewCustomRoom}
          placeholder="Add custom room (e.g. Garage)"
          placeholderTextColor={theme.roles.textMuted}
          onSubmitEditing={addCustomRoom}
          style={[
            styles.input,
            {
              flex: 1,
              backgroundColor: theme.roles.bg,
              color: theme.roles.text,
              borderColor: theme.roles.borderStrong,
            },
          ]}
        />
        <Pressable
          onPress={addCustomRoom}
          disabled={!newCustomRoom.trim()}
          style={{
            paddingHorizontal: theme.spacing.lg,
            justifyContent: 'center',
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            opacity: newCustomRoom.trim() ? 1 : 0.4,
          }}
        >
          <Plus size={20} color={theme.roles.textOnAccent} />
        </Pressable>
      </View>
    </View>
  );

  const availableRooms = useMemo(() => {
    const rooms: { key: string; label: string }[] = [
      { key: '', label: 'General' },
    ];
    template?.rooms.forEach((room) => {
      if ((roomCounts[room.key] ?? 0) > 0) {
        rooms.push({ key: room.key, label: room.name });
      }
    });
    customRooms.forEach((r) => {
      if (r.count > 0) rooms.push({ key: r.name, label: r.name });
    });
    return rooms;
  }, [template, roomCounts, customRooms]);

  const addCustomChore = () => {
    if (!newChoreName.trim()) return;
    setCustomChores((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${Math.random()}`,
        title: newChoreName.trim(),
        effort: newChoreEffort,
        recurrence: newChoreRecurrence,
        room: newChoreRoom,
      },
    ]);
    setNewChoreName('');
    setNewChoreEffort(30);
    setNewChoreRecurrence('weekly');
    setNewChoreRoom('');
    setShowNewChoreForm(false);
  };

  const tasksByRoom = useMemo(() => {
    const grouped: Record<string, ListTemplateTask[]> = {};
    const general: ListTemplateTask[] = [];
    template?.suggestedTasks.forEach((task) => {
      if (task.room) {
        if (!grouped[task.room]) grouped[task.room] = [];
        grouped[task.room].push(task);
      } else {
        general.push(task);
      }
    });
    return { grouped, general };
  }, [template]);

  const renderTaskCard = (task: ListTemplateTask) => {
    const isSelected = selectedTasks.has(task.key);
    const isExpanded = expandedTaskKey === task.key;
    const showRecurrencePicker = recurrencePickerKey === task.key;

    return (
      <View
        key={task.key}
        style={{
          backgroundColor: theme.roles.bg,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: isSelected
            ? theme.roles.accent
            : theme.roles.borderStrong,
        }}
      >
        <Pressable
          onPress={() => toggleTask(task.key)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: theme.spacing.md,
            gap: theme.spacing.md,
          }}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              borderWidth: theme.shape.borderWidthStrong,
              borderColor: isSelected
                ? theme.roles.accent
                : theme.roles.borderStrong,
              backgroundColor: isSelected ? theme.roles.accent : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isSelected && <Check size={14} color={theme.roles.textOnAccent} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
            >
              {task.title}
            </Text>
            <Text
              style={{
                fontSize: theme.typography.fontSize.xs,
                color: theme.roles.textMuted,
                marginTop: 2,
              }}
            >
              {taskEffort(task)} min · {recurrenceLabel(taskRecurrence(task))}
            </Text>
          </View>
          <Pressable
            hitSlop={8}
            onPress={() => setExpandedTaskKey(isExpanded ? null : task.key)}
          >
            {isExpanded ? (
              <ChevronUp size={18} color={theme.roles.textMuted} />
            ) : (
              <ChevronDown size={18} color={theme.roles.textMuted} />
            )}
          </Pressable>
        </Pressable>

        {isExpanded && (
          <View
            style={{
              paddingHorizontal: theme.spacing.md,
              paddingBottom: theme.spacing.md,
              gap: theme.spacing.md,
              borderTopWidth: theme.shape.borderWidth,
              borderTopColor: theme.roles.borderStrong,
              paddingTop: theme.spacing.md,
            }}
          >
            {!!task.description && (
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.textMuted,
                }}
              >
                {task.description}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.miniLabel, { color: theme.roles.textMuted }]}>
                  Effort (min)
                </Text>
                <TextInput
                  value={String(taskEffort(task) ?? '')}
                  onChangeText={(v) => {
                    const n = parseInt(v, 10);
                    customizeTask(task.key, 'effort', Number.isFinite(n) && n > 0 ? n : 1);
                  }}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.roles.surface,
                      color: theme.roles.text,
                      borderColor: theme.roles.borderStrong,
                    },
                  ]}
                />
              </View>
              <View style={{ flex: 1.4 }}>
                <Text style={[styles.miniLabel, { color: theme.roles.textMuted }]}>
                  Frequency
                </Text>
                <Pressable
                  onPress={() =>
                    setRecurrencePickerKey(showRecurrencePicker ? null : task.key)
                  }
                  style={[
                    styles.input,
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: theme.roles.surface,
                      borderColor: theme.roles.borderStrong,
                    },
                  ]}
                >
                  <Text style={{ color: theme.roles.text }}>
                    {recurrenceLabel(taskRecurrence(task))}
                  </Text>
                  {showRecurrencePicker ? (
                    <ChevronUp size={16} color={theme.roles.textMuted} />
                  ) : (
                    <ChevronDown size={16} color={theme.roles.textMuted} />
                  )}
                </Pressable>
                {showRecurrencePicker && (
                  <View
                    style={{
                      marginTop: theme.spacing.xs,
                      backgroundColor: theme.roles.bg,
                      borderRadius: theme.borderRadius.md,
                      borderWidth: theme.shape.borderWidth,
                      borderColor: theme.roles.borderStrong,
                      overflow: 'hidden',
                    }}
                  >
                    {recurrenceOptions.map((opt) => {
                      const active = taskRecurrence(task) === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => {
                            customizeTask(task.key, 'recurrence', opt.value);
                            setRecurrencePickerKey(null);
                          }}
                          style={{
                            paddingVertical: theme.spacing.sm,
                            paddingHorizontal: theme.spacing.md,
                            backgroundColor: active
                              ? theme.roles.accentSoft ?? theme.roles.surface
                              : 'transparent',
                          }}
                        >
                          <Text
                            style={{
                              color: active
                                ? theme.roles.accent
                                : theme.roles.text,
                              fontFamily: active
                                ? theme.typography.fontFamily.semibold
                                : theme.typography.fontFamily.regular,
                            }}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderCustomChoreCard = (chore: CustomChore) => {
    const roomLabel =
      availableRooms.find((r) => r.key === chore.room)?.label ?? 'General';
    return (
      <View
        key={chore.id}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          padding: theme.spacing.md,
          backgroundColor: theme.roles.bg,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.accent,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
            }}
          >
            {chore.title}
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.xs,
              color: theme.roles.textMuted,
              marginTop: 2,
            }}
          >
            {chore.effort} min · {recurrenceLabel(chore.recurrence)} · {roomLabel}
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          onPress={() =>
            setCustomChores((prev) => prev.filter((c) => c.id !== chore.id))
          }
        >
          <X size={18} color={theme.roles.textMuted} />
        </Pressable>
      </View>
    );
  };

  const renderAddCustomChoreForm = () => {
    if (!showNewChoreForm) {
      return (
        <Pressable
          onPress={() => setShowNewChoreForm(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.sm,
            padding: theme.spacing.md,
            borderRadius: theme.borderRadius.md,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.accent,
            borderStyle: 'dashed',
          }}
        >
          <Plus size={18} color={theme.roles.accentText} />
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.accentText,
              fontFamily: theme.typography.fontFamily.semibold,
            }}
          >
            Add custom chore
          </Text>
        </Pressable>
      );
    }

    return (
      <View
        style={{
          backgroundColor: theme.roles.bg,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.accent,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: theme.spacing.md,
            borderBottomWidth: theme.shape.borderWidth,
            borderBottomColor: theme.roles.borderStrong,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
            }}
          >
            New custom chore
          </Text>
          <Pressable hitSlop={8} onPress={() => setShowNewChoreForm(false)}>
            <X size={18} color={theme.roles.textMuted} />
          </Pressable>
        </View>

        <View style={{ padding: theme.spacing.md, gap: theme.spacing.md }}>
          <View>
            <Text style={[styles.miniLabel, { color: theme.roles.textMuted }]}>
              Name
            </Text>
            <TextInput
              value={newChoreName}
              onChangeText={setNewChoreName}
              placeholder="e.g. Clean out fridge"
              placeholderTextColor={theme.roles.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.roles.surface,
                  color: theme.roles.text,
                  borderColor: theme.roles.borderStrong,
                },
              ]}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.miniLabel, { color: theme.roles.textMuted }]}>
                Effort (min)
              </Text>
              <TextInput
                value={String(newChoreEffort)}
                onChangeText={(v) => {
                  const n = parseInt(v, 10);
                  setNewChoreEffort(Number.isFinite(n) && n > 0 ? n : 1);
                }}
                keyboardType="number-pad"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.roles.surface,
                    color: theme.roles.text,
                    borderColor: theme.roles.borderStrong,
                  },
                ]}
              />
            </View>

            <View style={{ flex: 1.4 }}>
              <Text style={[styles.miniLabel, { color: theme.roles.textMuted }]}>
                Frequency
              </Text>
              <Pressable
                onPress={() => {
                  setShowNewChoreRecurrencePicker((v) => !v);
                  setShowNewChoreRoomPicker(false);
                }}
                style={[
                  styles.input,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: theme.roles.surface,
                    borderColor: theme.roles.borderStrong,
                  },
                ]}
              >
                <Text style={{ color: theme.roles.text }}>
                  {recurrenceLabel(newChoreRecurrence)}
                </Text>
                {showNewChoreRecurrencePicker ? (
                  <ChevronUp size={16} color={theme.roles.textMuted} />
                ) : (
                  <ChevronDown size={16} color={theme.roles.textMuted} />
                )}
              </Pressable>
              {showNewChoreRecurrencePicker && (
                <View
                  style={{
                    marginTop: theme.spacing.xs,
                    backgroundColor: theme.roles.bg,
                    borderRadius: theme.borderRadius.md,
                    borderWidth: theme.shape.borderWidth,
                    borderColor: theme.roles.borderStrong,
                    overflow: 'hidden',
                    zIndex: 10,
                  }}
                >
                  {recurrenceOptions.map((opt) => (
                    <Pressable
                      key={opt.value}
                      onPress={() => {
                        setNewChoreRecurrence(opt.value);
                        setShowNewChoreRecurrencePicker(false);
                      }}
                      style={{
                        paddingVertical: theme.spacing.sm,
                        paddingHorizontal: theme.spacing.md,
                        backgroundColor:
                          newChoreRecurrence === opt.value
                            ? theme.roles.accentSoft ?? theme.roles.surface
                            : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          color:
                            newChoreRecurrence === opt.value
                              ? theme.roles.accent
                              : theme.roles.text,
                          fontFamily:
                            newChoreRecurrence === opt.value
                              ? theme.typography.fontFamily.semibold
                              : theme.typography.fontFamily.regular,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>

          <View>
            <Text style={[styles.miniLabel, { color: theme.roles.textMuted }]}>
              Room
            </Text>
            <Pressable
              onPress={() => {
                setShowNewChoreRoomPicker((v) => !v);
                setShowNewChoreRecurrencePicker(false);
              }}
              style={[
                styles.input,
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: theme.roles.surface,
                  borderColor: theme.roles.borderStrong,
                },
              ]}
            >
              <Text style={{ color: theme.roles.text }}>
                {availableRooms.find((r) => r.key === newChoreRoom)?.label ?? 'General'}
              </Text>
              {showNewChoreRoomPicker ? (
                <ChevronUp size={16} color={theme.roles.textMuted} />
              ) : (
                <ChevronDown size={16} color={theme.roles.textMuted} />
              )}
            </Pressable>
            {showNewChoreRoomPicker && (
              <View
                style={{
                  marginTop: theme.spacing.xs,
                  backgroundColor: theme.roles.bg,
                  borderRadius: theme.borderRadius.md,
                  borderWidth: theme.shape.borderWidth,
                  borderColor: theme.roles.borderStrong,
                  overflow: 'hidden',
                  zIndex: 10,
                }}
              >
                {availableRooms.map((room) => {
                  const RoomPickerIcon = getRoomIcon(room.key);
                  return (
                  <Pressable
                    key={room.key}
                    onPress={() => {
                      setNewChoreRoom(room.key);
                      setShowNewChoreRoomPicker(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: theme.spacing.sm,
                      paddingVertical: theme.spacing.sm,
                      paddingHorizontal: theme.spacing.md,
                      backgroundColor:
                        newChoreRoom === room.key
                          ? theme.roles.accentSoft ?? theme.roles.surface
                          : 'transparent',
                    }}
                  >
                    <RoomPickerIcon size={16} color={newChoreRoom === room.key ? theme.roles.accent : theme.roles.textMuted} />
                    <Text
                      style={{
                        color:
                          newChoreRoom === room.key
                            ? theme.roles.accent
                            : theme.roles.text,
                        fontFamily:
                          newChoreRoom === room.key
                            ? theme.typography.fontFamily.semibold
                            : theme.typography.fontFamily.regular,
                      }}
                    >
                      {room.label}
                    </Text>
                  </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <Pressable
            onPress={addCustomChore}
            disabled={!newChoreName.trim()}
            style={{
              paddingVertical: theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              backgroundColor: theme.roles.accent,
              alignItems: 'center',
              opacity: newChoreName.trim() ? 1 : 0.4,
            }}
          >
            <Text
              style={{
                color: theme.roles.textOnAccent,
                fontFamily: theme.typography.fontFamily.semibold,
              }}
            >
              Add chore
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderTasksStep = () => {
    if (!template) return null;
    const allKeys = template.suggestedTasks.map((t) => t.key);
    const allSelected = allKeys.every((k) => selectedTasks.has(k));

    return (
      <View style={{ gap: theme.spacing.lg }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.textMuted,
            }}
          >
            {selectedTasks.size} of {allKeys.length} tasks selected
          </Text>
          <Pressable
            onPress={() =>
              setSelectedTasks(allSelected ? new Set() : new Set(allKeys))
            }
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.accentText,
                fontFamily: theme.typography.fontFamily.semibold,
              }}
            >
              {allSelected ? 'Deselect all' : 'Select all'}
            </Text>
          </Pressable>
        </View>

        {Object.entries(tasksByRoom.grouped).map(([roomKey, tasks]) => {
          const roomConfig = template.rooms.find((r) => r.key === roomKey);
          const count = roomCounts[roomKey] ?? 0;
          if (count === 0) return null;

          return (
            <View key={roomKey} style={{ gap: theme.spacing.sm }}>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                }}
              >
                {roomConfig?.icon} {roomConfig?.name}{' '}
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.xs,
                    color: theme.roles.textMuted,
                  }}
                >
                  ({count})
                </Text>
              </Text>
              {tasks.map((task) => renderTaskCard(task))}
            </View>
          );
        })}

        {tasksByRoom.general.length > 0 && (
          <View style={{ gap: theme.spacing.sm }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
            >
              General
            </Text>
            {tasksByRoom.general.map((task) => renderTaskCard(task))}
          </View>
        )}

        <View style={{ gap: theme.spacing.sm }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
            }}
          >
            Custom chores
          </Text>
          {customChores.map((chore) => renderCustomChoreCard(chore))}
          {renderAddCustomChoreForm()}
        </View>
      </View>
    );
  };

  if (templateLoading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.roles.surface, alignItems: 'center', justifyContent: 'center' },
        ]}
      >
        <ActivityIndicator color={theme.roles.accentText} />
      </View>
    );
  }

  if (!template) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.roles.surface, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl },
        ]}
      >
        <Home size={32} color={theme.roles.textMuted} />
        <Text
          style={{
            color: theme.roles.text,
            textAlign: 'center',
            marginTop: theme.spacing.md,
          }}
        >
          Household chores template is unavailable. Try again shortly.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingTop: insets.top + theme.spacing.md,
          paddingBottom: theme.spacing.md,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.roles.borderStrong,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
            <X size={24} color={theme.roles.textMuted} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <Home size={22} color={theme.roles.text} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.xl,
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
              }}
            >
              {template.name}
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>
        <Text
          style={{
            fontSize: theme.typography.fontSize.sm,
            color: theme.roles.textMuted,
            marginTop: theme.spacing.xs,
            textAlign: 'center',
          }}
        >
          {STEPS[stepIndex].subtitle}
        </Text>
      </View>

      {renderStepIndicator()}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.xl + 80,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 'sharing' && renderSharingStep()}
        {step === 'rooms' && renderRoomsStep()}
        {step === 'tasks' && renderTasksStep()}
      </ScrollView>

      {/* Footer */}
      <View
        style={{
          flexDirection: 'row',
          gap: theme.spacing.md,
          padding: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.md,
          backgroundColor: theme.roles.bg,
          borderTopWidth: theme.shape.borderWidth,
          borderTopColor: theme.roles.borderStrong,
        }}
      >
        {stepIndex > 0 ? (
          <Pressable
            onPress={handleBack}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
              paddingVertical: theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              backgroundColor: theme.roles.surface,
            }}
          >
            <ChevronLeft size={20} color={theme.roles.text} />
            <Text style={{ color: theme.roles.text }}>Back</Text>
          </Pressable>
        ) : (
          <View style={{ flex: 1 }} />
        )}
        <Pressable
          onPress={step === 'tasks' ? handleSubmit : handleNext}
          disabled={!canGoNext() || isCreating}
          style={{
            flex: 2,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.sm,
            paddingVertical: theme.spacing.md,
            borderRadius: theme.borderRadius.md,
            backgroundColor: theme.roles.accent,
            opacity: !canGoNext() || isCreating ? 0.5 : 1,
          }}
        >
          {isCreating ? (
            <ActivityIndicator color={theme.roles.textOnAccent} />
          ) : (
            <>
              <Text
                style={{
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                  fontSize: theme.typography.fontSize.base,
                }}
              >
                {step === 'tasks'
                  ? `Create list (${selectedTasks.size + customChores.length})`
                  : 'Continue'}
              </Text>
              {step !== 'tasks' && (
                <ChevronRight size={20} color={theme.roles.textOnAccent} />
              )}
            </>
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
  },
});
