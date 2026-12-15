import type { ReactNode } from 'react';
import { getListColor, getListTint } from '../../config/listColors';
import styles from './TaskListAccordion.module.css';

interface TaskListAccordionProps<TItem = unknown> {
  listId: string;
  listName: string;
  listType?: string;
  listColor?: number;
  items: TItem[];
  isExpanded: boolean;
  onToggle: () => void;
  // Optional checkbox for group selection
  showGroupCheckbox?: boolean;
  groupCheckboxChecked?: boolean;
  groupCheckboxIndeterminate?: boolean;
  onGroupCheckboxChange?: () => void;
  // Count display
  countDisplay: string;
  // Render function for individual items
  renderItem: (item: TItem, index: number) => ReactNode;
  // Optional custom class names
  className?: string;
  // Optional footer content
  footer?: ReactNode;
  // All items completed flag
  allCompleted?: boolean;
}

export const TaskListAccordion = <TItem = unknown,>({
  listId: _listId,
  listName,
  listType,
  listColor,
  items,
  isExpanded,
  onToggle,
  showGroupCheckbox = false,
  groupCheckboxChecked = false,
  groupCheckboxIndeterminate = false,
  onGroupCheckboxChange,
  countDisplay,
  renderItem,
  className = '',
  footer,
  allCompleted = false,
}: TaskListAccordionProps<TItem>) => {

  return (
    <div className={`${styles.listGroup} ${allCompleted ? styles.completed : ''} ${className}`}>
      <div
        className={styles.listGroupHeader}
        style={{ background: getListTint(listColor), boxShadow: `inset 3px 0 0 ${getListColor(listColor)}` }}
      >
        {showGroupCheckbox && (
          <label
            className={styles.listGroupCheckbox}
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={groupCheckboxChecked}
              ref={(el) => {
                if (el) el.indeterminate = groupCheckboxIndeterminate;
              }}
              onChange={onGroupCheckboxChange}
            />
            <span className={styles.checkmark}></span>
          </label>
        )}
        <button className={styles.listGroupToggle} onClick={onToggle}>
          <span className={styles.listGroupName}>{listName}</span>
          {listType && <span className={styles.listGroupType}>{listType}</span>}
          <span className={styles.listGroupCount}>{countDisplay}</span>
          <span className={`${styles.chevron} ${isExpanded ? styles.expanded : ''}`}>
            &#9662;
          </span>
        </button>
      </div>
      {isExpanded && (
        <div className={styles.listGroupItems}>
          {items.map((item, index) => renderItem(item, index))}
          {footer && <div className={styles.footer}>{footer}</div>}
        </div>
      )}
    </div>
  );
};
