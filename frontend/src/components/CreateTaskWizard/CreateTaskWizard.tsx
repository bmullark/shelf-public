import { useState, useEffect } from 'react';
import {
  useCreateTaskMutation,
  useGetTypesQuery,
  useGetListsQuery,
  useGetItemTemplatesQuery,
  useGetContactsQuery,
  useAddTaskToPlanMutation,
} from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import { BasicInfoStep } from '../../pages/CreateTask/BasicInfoStep';
import { DetailsStep } from '../../pages/CreateTask/DetailsStep';
import { AssigneesStep } from '../../pages/CreateTask/AssigneesStep';
import { ScheduleStep } from '../../pages/CreateTask/ScheduleStep';
import { PreviewStep } from '../../pages/CreateTask/PreviewStep';
import type { ScheduleType, List } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from '../../pages/CreateTask/CreateTaskWizard.module.css';
import { X } from 'lucide-react';

type WizardStep = 'basic-info' | 'details' | 'assignees' | 'schedule' | 'preview';

interface CreateTaskWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  list?: List;
  /** Typed in Home's "Add" sheet before "More options". */
  initialTitle?: string;
  initialListId?: string;
  /** "More" from Quick add opens on the second page. */
  initialStep?: WizardStep;
}

export const CreateTaskWizard = ({ isOpen, onClose, onSuccess, list, initialTitle, initialListId, initialStep }: CreateTaskWizardProps) => {
  const { user } = useAppSelector((state) => state.auth);
  const [createTask, { isLoading }] = useCreateTaskMutation();
  const [addTaskToPlan] = useAddTaskToPlanMutation();

  const { data: typesData } = useGetTypesQuery();
  const { data: listsData } = useGetListsQuery();
  const { data: contactsData } = useGetContactsQuery();

  const [step, setStep] = useState<WizardStep>(initialStep ?? 'basic-info');
  const [title, setTitle] = useState(initialTitle ?? '');
  const [description, setDescription] = useState('');
  const [typeId, setTypeId] = useState('');
  const [assignees, setAssignees] = useState<string[]>(user?._id ? [user._id] : []);
  const [listId, setListId] = useState(list?._id || initialListId || '');
  const [deadline, setDeadline] = useState('');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('none');
  const [selectedItems, setSelectedItems] = useState<Array<{ id: string; instruction: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdTaskTitle, setCreatedTaskTitle] = useState('');

  const types = typesData?.types || [];
  const contacts = contactsData?.contacts || [];
  const lists = listsData?.lists || [];

  // Initialize assignees from list if shared
  useEffect(() => {
    if (list && list.members && list.members.length > 1) {
      // List is shared - include all members
      const memberIds = list.members.map(m => typeof m === 'string' ? m : m._id);
      setAssignees(memberIds);
    }
  }, [list]);

  // Check if selected type is a list type and get item type
  const selectedType = types.find((t) => t._id === typeId);
  const isListType = selectedType?.format.endsWith('-list') || false;
  const itemTypeName = selectedType?.itemType || '';

  // Fetch item templates only when we have a list type selected
  const { data: itemsData } = useGetItemTemplatesQuery(itemTypeName, {
    skip: !isListType || !itemTypeName,
  });
  const items = itemsData?.items || [];

  // Reset items when type changes
  useEffect(() => {
    if (!isListType) {
      setSelectedItems([]);
    } else {
      // Clear list selection when switching to a list-type task
      setListId(list?._id || '');
    }
  }, [isListType, list]);

  const handleItemChange = (itemId: string, checked: boolean) => {
    if (checked) {
      setSelectedItems([...selectedItems, { id: itemId, instruction: '' }]);
    } else {
      setSelectedItems(selectedItems.filter((item) => item.id !== itemId));
    }
  };

  const handleInstructionChange = (itemId: string, instruction: string) => {
    setSelectedItems(
      selectedItems.map((item) =>
        item.id === itemId ? { ...item, instruction } : item
      )
    );
  };

  const handleEdit = () => {
    setStep('basic-info');
  };

  const isDeadlineToday = (deadlineStr: string): boolean => {
    if (!deadlineStr) return false;
    const deadlineDate = new Date(deadlineStr);
    const today = new Date();
    deadlineDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    return deadlineDate.getTime() === today.getTime();
  };

  const handleConfirm = async () => {
    setError(null);

    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    try {
      const taskData: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        type: typeId || undefined,
        assignees: assignees.length > 0 ? assignees : undefined,
        list: listId || list?._id || undefined,
        state: 'todo',
        deadline: deadline ? new Date(deadline).getTime().toString() : undefined,
        schedule: scheduleType !== 'none' ? { type: scheduleType } : undefined,
        items: selectedItems.length > 0 ? selectedItems : undefined,
      };

      const result = await createTask(taskData).unwrap();

      // Check if deadline is today
      if (isDeadlineToday(deadline)) {
        // Add task to shelf
        try {
          await addTaskToPlan({ taskId: result.task._id }).unwrap();
        } catch (planErr) {
          console.error('Failed to add task to shelf:', planErr);
          // Don't fail the entire operation if adding to shelf fails
        }
      }

      // Show success message
      setCreatedTaskTitle(title);
      setShowSuccess(true);

      // Notify parent
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setError(apiError.data?.error || 'Failed to create task');
    }
  };

  const handleQuickSave = async () => {
    setError(null);

    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    try {
      const taskData: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        assignees: user?._id ? [user._id] : undefined,
        list: list?._id || undefined,
        state: 'todo',
      };

      const result = await createTask(taskData).unwrap();

      // Add to shelf if no list specified
      if (!list) {
        try {
          await addTaskToPlan({ taskId: result.task._id }).unwrap();
        } catch (planErr) {
          console.error('Failed to add task to shelf:', planErr);
        }
      }

      // Show success message
      setCreatedTaskTitle(title);
      setShowSuccess(true);

      // Notify parent
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setError(apiError.data?.error || 'Failed to create task');
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    onClose();
  };

  const getStepTitle = () => {
    if (list) {
      switch (step) {
        case 'basic-info':
          return `New ${list.name} Item`;
        case 'details':
          return 'Item Details';
        case 'assignees':
          return 'Assign Item';
        case 'schedule':
          return 'Schedule';
        case 'preview':
          return 'Preview Item';
        default:
          return `Create ${list.name} Item`;
      }
    }

    switch (step) {
      case 'basic-info':
        return 'New Task';
      case 'details':
        return 'Task Details';
      case 'assignees':
        return 'Assign Task';
      case 'schedule':
        return 'Schedule';
      case 'preview':
        return 'Preview Task';
      default:
        return 'Create Task';
    }
  };

  const getTitlePlaceholder = () => {
    return list ? 'Enter title' : 'Enter task title';
  };

  const getDescriptionPlaceholder = () => {
    return list ? 'Add more details...' : 'Add more details about this task';
  };

  // Determine next step based on whether list is provided
  const getNextStepAfterBasic = (): WizardStep => {
    if (list) {
      // Skip details step (type and list)
      // If list is shared, skip assignees
      if (list.members && list.members.length > 1) {
        return 'preview'; // Skip assignees and schedule
      }
      return 'assignees';
    }
    return 'details';
  };

  const getNextStepAfterDetails = (): WizardStep => {
    return 'assignees';
  };

  const getNextStepAfterAssignees = (): WizardStep => {
    if (list) {
      // Skip schedule step when list is provided
      return 'preview';
    }
    return 'schedule';
  };

  const getPreviousStepBeforePreview = (): WizardStep => {
    if (list) {
      // If list is shared, came from basic-info
      if (list.members && list.members.length > 1) {
        return 'basic-info';
      }
      return 'assignees';
    }
    return 'schedule';
  };

  const getPreviousStepBeforeAssignees = (): WizardStep => {
    if (list) {
      return 'basic-info';
    }
    return 'details';
  };

  if (!isOpen) return null;

  return (
    <>
      <div className={styles.overlay} onClick={onClose}>
        <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
          <div className={styles.header}>
            <h2 className={styles.title}>{getStepTitle()}</h2>
            <button className={styles.closeButton} onClick={onClose}>
              <X size={24} />
            </button>
          </div>

          <div className={styles.content}>
            {error && (
              <div style={{ padding: '1rem', background: 'var(--danger-soft)', borderRadius: 'var(--radius-control)', color: 'var(--danger)', marginBottom: '1rem' }}>
                {error}
              </div>
            )}

            {step === 'basic-info' && (
              <BasicInfoStep
                title={title}
                description={description}
                titlePlaceholder={getTitlePlaceholder()}
                descriptionPlaceholder={getDescriptionPlaceholder()}
                onTitleChange={setTitle}
                onDescriptionChange={setDescription}
                onNext={() => setStep(getNextStepAfterBasic())}
                onQuickSave={handleQuickSave}
                isLoading={isLoading}
              />
            )}

            {step === 'details' && !list && (
              <DetailsStep
                types={types}
                lists={lists}
                items={items}
                typeId={typeId}
                listId={listId}
                selectedItems={selectedItems}
                isListType={isListType}
                onTypeChange={setTypeId}
                onListChange={setListId}
                onItemChange={handleItemChange}
                onInstructionChange={handleInstructionChange}
                onBack={() => setStep('basic-info')}
                onNext={() => setStep(getNextStepAfterDetails())}
              />
            )}

            {step === 'assignees' && !(list && list.members && list.members.length > 1) && (
              <AssigneesStep
                assignees={assignees}
                currentUser={user}
                onAssigneesChange={setAssignees}
                onBack={() => setStep(getPreviousStepBeforeAssignees())}
                onNext={() => setStep(getNextStepAfterAssignees())}
              />
            )}

            {step === 'schedule' && !list && (
              <ScheduleStep
                deadline={deadline}
                scheduleType={scheduleType}
                onDeadlineChange={setDeadline}
                onScheduleTypeChange={setScheduleType}
                onBack={() => setStep('assignees')}
                onNext={() => setStep('preview')}
              />
            )}

            {step === 'preview' && (
              <PreviewStep
                title={title}
                description={description}
                typeId={typeId}
                listId={listId || list?._id || ''}
                assignees={assignees}
                deadline={deadline}
                scheduleType={scheduleType}
                selectedItems={selectedItems}
                types={types}
                lists={list ? [list, ...lists] : lists}
                items={items}
                currentUser={user}
                contacts={contacts}
                onEdit={handleEdit}
                onConfirm={handleConfirm}
                onBack={() => setStep(getPreviousStepBeforePreview())}
                isLoading={isLoading}
              />
            )}
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccess && (
        <div className={styles.successOverlay} onClick={handleSuccessClose}>
          <div className={styles.successModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.successIcon}>✓</div>
            <h2 className={styles.successTitle}>{list ? 'Item Created!' : 'Task Created!'}</h2>
            <p className={styles.successMessage}>
              <strong>{createdTaskTitle}</strong> has been added{list ? ` to ${list.name}` : ' to your tasks'}.
            </p>
            <button className={cx(buttonClass({ variant: 'primary' }), styles.successButton)} onClick={handleSuccessClose}>
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
