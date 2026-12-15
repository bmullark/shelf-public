import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useGetListTemplateQuery,
  useGetContactsQuery,
  useSearchUsersQuery,
  useCreateFromTemplateMutation,
} from '@indy-kitty/shared';
import type { User, ListTemplateTask, RecurrenceType } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './HouseholdChoresWizard.module.css';

type WizardStep = 'sharing' | 'rooms' | 'tasks';

interface TaskCustomization {
  effort?: number;
  recurrence?: RecurrenceType;
}

const recurrenceOptions: { value: RecurrenceType; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'every-other-day', label: 'Every other day' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'bi-weekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'bi-annually', label: 'Twice a year' },
  { value: 'annually', label: 'Yearly' },
];

interface HouseholdChoresWizardProps {
  onClose?: () => void;
}

export const HouseholdChoresWizard = ({ onClose }: HouseholdChoresWizardProps) => {
  const navigate = useNavigate();
  const { data: templateData, isLoading: templateLoading } = useGetListTemplateQuery('household-chores');
  const { data: contactsData } = useGetContactsQuery();
  const [createFromTemplate, { isLoading: isCreating }] = useCreateFromTemplateMutation();

  const [step, setStep] = useState<WizardStep>('sharing');
  const [listName, setListName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [roomCounts, setRoomCounts] = useState<Record<string, number>>({});
  const [customRooms, setCustomRooms] = useState<Array<{ name: string; count: number }>>([]);
  const [newCustomRoom, setNewCustomRoom] = useState('');
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [taskCustomizations, setTaskCustomizations] = useState<Record<string, TaskCustomization>>({});
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Search for users by email
  const { data: searchResults } = useSearchUsersQuery(searchQuery, {
    skip: searchQuery.length < 3,
  });

  const template = templateData?.template;
  const contacts = contactsData?.contacts || [];

  // Initialize room counts from template defaults
  useMemo(() => {
    if (template && Object.keys(roomCounts).length === 0) {
      const defaults: Record<string, number> = {};
      template.rooms.forEach(room => {
        defaults[room.key] = room.defaultCount;
      });
      setRoomCounts(defaults);
    }
  }, [template, roomCounts]);

  // Initialize selected tasks with all tasks selected
  useMemo(() => {
    if (template && selectedTasks.size === 0) {
      const allTaskKeys = new Set(template.suggestedTasks.map(t => t.key));
      setSelectedTasks(allTaskKeys);
    }
  }, [template, selectedTasks.size]);

  const handleContactToggle = (userId: string) => {
    setSelectedContacts(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleRoomCountChange = (roomKey: string, delta: number) => {
    setRoomCounts(prev => ({
      ...prev,
      [roomKey]: Math.max(0, (prev[roomKey] || 0) + delta),
    }));
  };

  const handleAddCustomRoom = () => {
    if (newCustomRoom.trim()) {
      setCustomRooms(prev => [...prev, { name: newCustomRoom.trim(), count: 1 }]);
      setNewCustomRoom('');
    }
  };

  const handleCustomRoomCountChange = (index: number, delta: number) => {
    setCustomRooms(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        count: Math.max(0, updated[index].count + delta),
      };
      return updated.filter(r => r.count > 0);
    });
  };

  const handleTaskToggle = (taskKey: string) => {
    setSelectedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskKey)) {
        newSet.delete(taskKey);
      } else {
        newSet.add(taskKey);
      }
      return newSet;
    });
  };

  const handleSelectAllTasks = () => {
    if (template) {
      setSelectedTasks(new Set(template.suggestedTasks.map(t => t.key)));
    }
  };

  const handleDeselectAllTasks = () => {
    setSelectedTasks(new Set());
  };

  const handleTaskCustomization = (taskKey: string, field: 'effort' | 'recurrence', value: number | RecurrenceType) => {
    setTaskCustomizations(prev => ({
      ...prev,
      [taskKey]: {
        ...prev[taskKey],
        [field]: value,
      },
    }));
  };

  const getTaskEffort = (task: ListTemplateTask): number => {
    return taskCustomizations[task.key]?.effort ?? task.effort;
  };

  const getTaskRecurrence = (task: ListTemplateTask): RecurrenceType => {
    return taskCustomizations[task.key]?.recurrence ?? task.recurrence;
  };

  const handleSubmit = async () => {
    if (selectedTasks.size === 0) {
      setError('Please select at least one task');
      return;
    }

    setError(null);

    try {
      const result = await createFromTemplate({
        templateType: 'household-chores',
        name: listName.trim() || undefined,
        sharedWith: selectedContacts,
        rooms: roomCounts,
        selectedTasks: Array.from(selectedTasks),
        taskCustomizations,
        customRooms: customRooms.filter(r => r.count > 0),
      }).unwrap();

      // Navigate to the new list
      navigate(`/lists/${result.list._id}`);
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setError(apiError.data?.error || 'Failed to create list');
    }
  };

  const renderStepIndicator = () => (
    <div className={styles.stepIndicator}>
      <button
        className={`${styles.stepDot} ${step === 'sharing' ? styles.active : ''}`}
        onClick={() => setStep('sharing')}
      >
        <span>1</span>
        <span className={styles.stepLabel}>Share</span>
      </button>
      <div className={styles.stepLine} />
      <button
        className={`${styles.stepDot} ${step === 'rooms' ? styles.active : ''}`}
        onClick={() => setStep('rooms')}
      >
        <span>2</span>
        <span className={styles.stepLabel}>Rooms</span>
      </button>
      <div className={styles.stepLine} />
      <button
        className={`${styles.stepDot} ${step === 'tasks' ? styles.active : ''}`}
        onClick={() => setStep('tasks')}
      >
        <span>3</span>
        <span className={styles.stepLabel}>Tasks</span>
      </button>
    </div>
  );

  const renderSharingStep = () => (
    <div className={styles.stepContent}>
      <h2>Share with housemates</h2>
      <p className={styles.stepDescription}>
        Select contacts to share this list with. They&apos;ll be able to see and complete tasks.
      </p>

      <div className={styles.nameInput}>
        <label htmlFor="listName">List Name (optional)</label>
        <input
          id="listName"
          type="text"
          placeholder="Household Chores"
          value={listName}
          onChange={(e) => setListName(e.target.value)}
        />
      </div>

      <div className={styles.searchInput}>
        <input
          type="text"
          placeholder="Search by email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {searchQuery.length >= 3 && searchResults?.users && searchResults.users.length > 0 && (
        <div className={styles.searchResults}>
          {searchResults.users.map(user => (
            <button
              key={user._id}
              className={`${styles.userItem} ${selectedContacts.includes(user._id) ? styles.selected : ''}`}
              onClick={() => handleContactToggle(user._id)}
            >
              <div className={styles.userInfo}>
                <span className={styles.userName}>{user.name}</span>
                <span className={styles.userEmail}>{user.email}</span>
              </div>
              {selectedContacts.includes(user._id) && <span className={styles.checkmark}>&#x2713;</span>}
            </button>
          ))}
        </div>
      )}

      {contacts.length > 0 && (
        <>
          <h3 className={styles.sectionTitle}>Your Contacts</h3>
          <div className={styles.contactsList}>
            {contacts.map((contact: User) => (
              <button
                key={contact._id}
                className={`${styles.userItem} ${selectedContacts.includes(contact._id) ? styles.selected : ''}`}
                onClick={() => handleContactToggle(contact._id)}
              >
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{contact.name}</span>
                  <span className={styles.userEmail}>{contact.email}</span>
                </div>
                {selectedContacts.includes(contact._id) && <span className={styles.checkmark}>&#x2713;</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {selectedContacts.length > 0 && (
        <div className={styles.selectedSummary}>
          {selectedContacts.length} contact{selectedContacts.length !== 1 ? 's' : ''} selected
        </div>
      )}
    </div>
  );

  const renderRoomsStep = () => (
    <div className={styles.stepContent}>
      <h2>Configure your spaces</h2>
      <p className={styles.stepDescription}>
        Adjust the number of each room type. Tasks will be created for each instance.
      </p>

      <div className={styles.roomsList}>
        {template?.rooms.map(room => (
          <div key={room.key} className={styles.roomItem}>
            <div className={styles.roomInfo}>
              <span className={styles.roomIcon}>{room.icon}</span>
              <span className={styles.roomName}>{room.name}</span>
            </div>
            <div className={styles.roomCounter}>
              <button
                className={styles.counterButton}
                onClick={() => handleRoomCountChange(room.key, -1)}
                disabled={(roomCounts[room.key] || 0) <= 0}
              >
                -
              </button>
              <span className={styles.counterValue}>{roomCounts[room.key] || 0}</span>
              <button
                className={styles.counterButton}
                onClick={() => handleRoomCountChange(room.key, 1)}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      {customRooms.length > 0 && (
        <div className={styles.customRoomsList}>
          <h3 className={styles.sectionTitle}>Custom Rooms</h3>
          {customRooms.map((room, index) => (
            <div key={index} className={styles.roomItem}>
              <div className={styles.roomInfo}>
                <span className={styles.roomIcon}>&#x1F3E0;</span>
                <span className={styles.roomName}>{room.name}</span>
              </div>
              <div className={styles.roomCounter}>
                <button
                  className={styles.counterButton}
                  onClick={() => handleCustomRoomCountChange(index, -1)}
                >
                  -
                </button>
                <span className={styles.counterValue}>{room.count}</span>
                <button
                  className={styles.counterButton}
                  onClick={() => handleCustomRoomCountChange(index, 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.addCustomRoom}>
        <input
          type="text"
          placeholder="Add custom room (e.g., Garage)"
          value={newCustomRoom}
          onChange={(e) => setNewCustomRoom(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddCustomRoom()}
        />
        <button onClick={handleAddCustomRoom} disabled={!newCustomRoom.trim()}>
          Add
        </button>
      </div>
    </div>
  );

  const renderTasksStep = () => {
    // Group tasks by room
    const tasksByRoom: Record<string, ListTemplateTask[]> = {};
    const generalTasks: ListTemplateTask[] = [];

    template?.suggestedTasks.forEach(task => {
      if (task.room) {
        if (!tasksByRoom[task.room]) {
          tasksByRoom[task.room] = [];
        }
        tasksByRoom[task.room].push(task);
      } else {
        generalTasks.push(task);
      }
    });

    return (
      <div className={styles.stepContent}>
        <div className={styles.tasksHeader}>
          <div>
            <h2>Select tasks</h2>
            <p className={styles.stepDescription}>
              Choose which tasks to include and customize their frequency.
            </p>
          </div>
          <div className={styles.taskActions}>
            <button className={styles.selectAllButton} onClick={handleSelectAllTasks}>
              Select All
            </button>
            <button className={styles.selectAllButton} onClick={handleDeselectAllTasks}>
              Deselect All
            </button>
          </div>
        </div>

        <div className={styles.selectedCount}>
          {selectedTasks.size} task{selectedTasks.size !== 1 ? 's' : ''} selected
        </div>

        {Object.entries(tasksByRoom).map(([roomKey, tasks]) => {
          const roomConfig = template?.rooms.find(r => r.key === roomKey);
          const roomCount = roomCounts[roomKey] || 0;

          if (roomCount === 0) return null;

          return (
            <div key={roomKey} className={styles.taskGroup}>
              <h3 className={styles.taskGroupTitle}>
                {roomConfig?.icon} {roomConfig?.name}
                <span className={styles.instanceCount}>({roomCount})</span>
              </h3>
              <div className={styles.tasksList}>
                {tasks.map(task => (
                  <div key={task.key} className={styles.taskItem}>
                    <div
                      className={styles.taskHeader}
                      onClick={() => handleTaskToggle(task.key)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedTasks.has(task.key)}
                        onChange={() => handleTaskToggle(task.key)}
                        className={styles.taskCheckbox}
                      />
                      <div className={styles.taskInfo}>
                        <span className={styles.taskTitle}>{task.title}</span>
                        <span className={styles.taskMeta}>
                          {getTaskEffort(task)}min &bull;{' '}
                          {recurrenceOptions.find(r => r.value === getTaskRecurrence(task))?.label}
                        </span>
                      </div>
                      <button
                        className={styles.expandButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedTask(expandedTask === task.key ? null : task.key);
                        }}
                      >
                        {expandedTask === task.key ? '&#x25B2;' : '&#x25BC;'}
                      </button>
                    </div>
                    {expandedTask === task.key && (
                      <div className={styles.taskDetails}>
                        <p className={styles.taskDescription}>{task.description}</p>
                        <div className={styles.customizeRow}>
                          <label>
                            Effort (min)
                            <input
                              type="number"
                              min="1"
                              value={getTaskEffort(task)}
                              onChange={(e) => handleTaskCustomization(task.key, 'effort', parseInt(e.target.value) || 1)}
                            />
                          </label>
                          <label>
                            Frequency
                            <select
                              value={getTaskRecurrence(task) || ''}
                              onChange={(e) => handleTaskCustomization(task.key, 'recurrence', e.target.value as RecurrenceType)}
                            >
                              {recurrenceOptions.map(opt => (
                                <option key={opt.value || 'none'} value={opt.value || ''}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {generalTasks.length > 0 && (
          <div className={styles.taskGroup}>
            <h3 className={styles.taskGroupTitle}>General Tasks</h3>
            <div className={styles.tasksList}>
              {generalTasks.map(task => (
                <div key={task.key} className={styles.taskItem}>
                  <div
                    className={styles.taskHeader}
                    onClick={() => handleTaskToggle(task.key)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedTasks.has(task.key)}
                      onChange={() => handleTaskToggle(task.key)}
                      className={styles.taskCheckbox}
                    />
                    <div className={styles.taskInfo}>
                      <span className={styles.taskTitle}>{task.title}</span>
                      <span className={styles.taskMeta}>
                        {getTaskEffort(task)}min &bull;{' '}
                        {recurrenceOptions.find(r => r.value === getTaskRecurrence(task))?.label}
                      </span>
                    </div>
                    <button
                      className={styles.expandButton}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedTask(expandedTask === task.key ? null : task.key);
                      }}
                    >
                      {expandedTask === task.key ? '&#x25B2;' : '&#x25BC;'}
                    </button>
                  </div>
                  {expandedTask === task.key && (
                    <div className={styles.taskDetails}>
                      <p className={styles.taskDescription}>{task.description}</p>
                      <div className={styles.customizeRow}>
                        <label>
                          Effort (min)
                          <input
                            type="number"
                            min="1"
                            value={getTaskEffort(task)}
                            onChange={(e) => handleTaskCustomization(task.key, 'effort', parseInt(e.target.value) || 1)}
                          />
                        </label>
                        <label>
                          Frequency
                          <select
                            value={getTaskRecurrence(task) || ''}
                            onChange={(e) => handleTaskCustomization(task.key, 'recurrence', e.target.value as RecurrenceType)}
                          >
                            {recurrenceOptions.map(opt => (
                              <option key={opt.value || 'none'} value={opt.value || ''}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (templateLoading) {
    return <div className={styles.loading}>Loading template...</div>;
  }

  if (!template) {
    return <div className={styles.error}>Template not found</div>;
  }

  return (
    <div className={styles.wizard}>
      <div className={styles.wizardHeader}>
        <button className={styles.closeButton} onClick={onClose || (() => navigate('/list-templates'))}>
          &times;
        </button>
        <div className={styles.templateInfo}>
          <span className={styles.templateIcon}>{template.icon}</span>
          <span className={styles.templateName}>{template.name}</span>
        </div>
      </div>

      {renderStepIndicator()}

      <div className={styles.wizardBody}>
        {step === 'sharing' && renderSharingStep()}
        {step === 'rooms' && renderRoomsStep()}
        {step === 'tasks' && renderTasksStep()}
      </div>

      {error && <div className={styles.errorMessage}>{error}</div>}

      <div className={styles.wizardFooter}>
        {step !== 'sharing' && (
          <button
            className={styles.backButton}
            onClick={() => setStep(step === 'tasks' ? 'rooms' : 'sharing')}
          >
            Back
          </button>
        )}
        {step !== 'tasks' ? (
          <button
            className={cx(buttonClass({ variant: 'primary' }), styles.nextButton)}
            onClick={() => setStep(step === 'sharing' ? 'rooms' : 'tasks')}
          >
            Next
          </button>
        ) : (
          <button
            className={cx(buttonClass({ variant: 'primary' }), styles.createButton)}
            onClick={handleSubmit}
            disabled={isCreating || selectedTasks.size === 0}
          >
            {isCreating ? 'Creating...' : `Create List (${selectedTasks.size} tasks)`}
          </button>
        )}
      </div>
    </div>
  );
};

export default HouseholdChoresWizard;
