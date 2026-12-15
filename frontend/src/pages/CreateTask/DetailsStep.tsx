import { useState } from 'react';
import { SelectionAccordion } from '../../components/SelectionAccordion';
import { buttonClass, cx } from '../../components/ui';
import styles from './CreateTaskWizard.module.css';

interface Type {
  _id: string;
  name: string;
  format: string;
}

interface List {
  _id: string;
  name: string;
  type: string;
}

interface Item {
  _id: string;
  title: string;
  metadata?: {
    sets?: number;
    reps?: number;
    weight?: number;
    duration?: number;
  };
}

interface DetailsStepProps {
  types: Type[];
  lists: List[];
  items: Item[];
  typeId: string;
  listId: string;
  selectedItems: Array<{ id: string; instruction: string }>;
  isListType: boolean;
  onTypeChange: (value: string) => void;
  onListChange: (value: string) => void;
  onItemChange: (itemId: string, checked: boolean) => void;
  onInstructionChange: (itemId: string, instruction: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export const DetailsStep = ({
  types,
  lists,
  items,
  typeId,
  listId,
  selectedItems,
  isListType,
  onTypeChange,
  onListChange,
  onItemChange,
  onInstructionChange,
  onBack,
  onNext,
}: DetailsStepProps) => {
  const [showItemSelection, setShowItemSelection] = useState(false);

  // Transform types to SelectionAccordion format
  const typeOptions = types.map((type) => ({
    id: type._id,
    label: type.name,
    subtitle: type.format,
  }));

  // Transform lists to SelectionAccordion format
  const listOptions = lists.map((list) => ({
    id: list._id,
    label: list.name,
    subtitle: list.type,
  }));

  return (
    <div className={styles.stepContent}>
      <p className={styles.description}>
        Add some details to help organize and track this task.
      </p>

      <div className={styles.formGroup}>
        <label>Type</label>
        <SelectionAccordion
          label="Type"
          value={typeId}
          options={typeOptions}
          placeholder="Select a type"
          onChange={onTypeChange}
        />
      </div>

      {isListType && (
        <div className={styles.formGroup}>
          <button
            type="button"
            className={styles.accordionButton}
            onClick={() => setShowItemSelection(!showItemSelection)}
          >
            <span>
              Select Items
              {selectedItems.length > 0 && (
                <span className={styles.selectedValue}>
                  : {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''} selected
                </span>
              )}
            </span>
            <span className={`${styles.accordionChevron} ${showItemSelection ? styles.expanded : ''}`}>
              &#9662;
            </span>
          </button>
          {showItemSelection && (
            <div className={styles.accordionContent}>
              <div className={styles.itemList}>
                {items.length === 0 ? (
                  <p className={styles.hint}>No items available for this type</p>
                ) : (
                  items.map((item) => {
                    const isSelected = selectedItems.some((si) => si.id === item._id);
                    const selectedItem = selectedItems.find((si) => si.id === item._id);

                    return (
                      <div key={item._id} className={styles.itemCard}>
                        <label className={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => onItemChange(item._id, e.target.checked)}
                          />
                          <span>
                            <strong>{item.title}</strong>
                            {item.metadata && (
                              <span className={styles.itemMetadata}>
                                {item.metadata.sets && ` - ${item.metadata.sets} sets`}
                                {item.metadata.reps && ` × ${item.metadata.reps} reps`}
                                {item.metadata.weight && ` @ ${item.metadata.weight}lbs`}
                                {item.metadata.duration && ` - ${item.metadata.duration}s`}
                              </span>
                            )}
                          </span>
                        </label>
                        {isSelected && (
                          <input
                            type="text"
                            className={styles.instructionInput}
                            placeholder="Add instruction (e.g., 3x12, quantity, notes)"
                            value={selectedItem?.instruction || ''}
                            onChange={(e) => onInstructionChange(item._id, e.target.value)}
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {!isListType && (
        <div className={styles.formGroup}>
          <label>List</label>
          <SelectionAccordion
            label="List"
            value={listId}
            options={listOptions}
            placeholder="Select a list"
            onChange={onListChange}
            allowEmpty
            emptyLabel="No list"
            groupBySubtitle={true}
          />
        </div>
      )}

      <div className={styles.footer}>
        <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onBack}>
          Back
        </button>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={onNext}>
          Next
        </button>
      </div>
    </div>
  );
};
