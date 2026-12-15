import { DEFAULT_EVENT_START, deadlineFromList, eventTimesFromList, type List, type ListDraftItem, type ListFormDraft, type ListFormStep, type ListType, type Task } from '@indy-kitty/shared';

export const LIST_FORM_STEPS: { key: ListFormStep; label: string }[] = [
  { key: 'details', label: 'Details' },
  { key: 'items', label: 'Items' },
  { key: 'share', label: 'When & who' },
];

export type ListFormAction =
  | { type: 'patch'; patch: Partial<ListFormDraft> }
  | { type: 'addItem'; title: string; description?: string; templateId?: string; id?: string }
  | { type: 'removeItem'; id: string }
  | { type: 'toggleMandatory'; id: string }
  | { type: 'toggleAssignee'; id: string; userId: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'load'; list: List; tasks: Task[] };

export const initialListForm = (type: ListType = 'standard'): ListFormDraft => ({
  step: 'details',
  name: '',
  description: '',
  type,
  deadline: null,
  endsAt: null,
  deadlineTime: '',
  parentId: '',
  eventId: '',
  subListType: 'standard',
  isPrivate: false,
  weeklyQuota: '',
  startTime: DEFAULT_EVENT_START,
  endTime: '',
  allDay: false,
  items: [],
  newItemTitle: '',
  groupId: null,
});

const stepAt = (step: ListFormStep, delta: number): ListFormStep => {
  const i = LIST_FORM_STEPS.findIndex((s) => s.key === step);
  const next = Math.min(Math.max(i + delta, 0), LIST_FORM_STEPS.length - 1);
  return LIST_FORM_STEPS[next].key;
};

const mapItem = (items: ListDraftItem[], id: string, fn: (i: ListDraftItem) => ListDraftItem) =>
  items.map((i) => (i.id === id ? fn(i) : i));


const idOf = (ref: unknown): string | null =>
  !ref ? null : typeof ref === 'string' ? ref : ((ref as { _id?: string })._id ?? null);

export function listFormReducer(state: ListFormDraft, action: ListFormAction): ListFormDraft {
  switch (action.type) {
    case 'patch':
      return { ...state, ...action.patch };
    case 'addItem': {
      const title = action.title.trim();
      if (!title) return state;
      const item: ListDraftItem = {
        id: action.id ?? `temp-${state.items.length}-${title}`,
        title,
        description: action.description,
        templateId: action.templateId,
        assignedTo: [],
        mandatory: false,
        isExisting: false,
      };
      return { ...state, items: [...state.items, item], newItemTitle: '' };
    }
    case 'removeItem':
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    case 'toggleMandatory':
      return { ...state, items: mapItem(state.items, action.id, (i) => ({ ...i, mandatory: !i.mandatory })) };
    case 'toggleAssignee':
      return {
        ...state,
        items: mapItem(state.items, action.id, (i) => ({
          ...i,
          assignedTo: i.assignedTo.includes(action.userId)
            ? i.assignedTo.filter((u) => u !== action.userId)
            : [...i.assignedTo, action.userId],
        })),
      };
    case 'next':
      return { ...state, step: stepAt(state.step, 1) };
    case 'back':
      return { ...state, step: stepAt(state.step, -1) };
    case 'load': {
      const { list, tasks } = action;
      const quota = list.settings?.weeklyQuota;
      return {
        ...state,
        name: list.name,
        description: list.description ?? '',
        type: list.type,
        ...eventTimesFromList(list),
        deadlineTime: deadlineFromList(list).time,
        weeklyQuota: quota && quota > 0 ? String(quota) : '',
        groupId: idOf(list.group),
        items: tasks.map((t) => ({
          id: t._id,
          title: t.title,
          description: t.description,
          assignedTo: (t.assignees ?? []).map(idOf).filter((x): x is string => Boolean(x)),
          mandatory: Boolean(t.sharedCompletion),
          isExisting: true,
        })),
      };
    }
    default:
      return state;
  }
}

/** Weekly target as a number (0 = none), clamped to the model's 0–21 range. */
export const quotaValue = (raw: string): number => Math.min(21, parseInt(raw, 10) || 0);
