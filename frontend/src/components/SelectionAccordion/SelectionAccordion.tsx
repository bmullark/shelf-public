import { useState } from 'react';
import styles from './SelectionAccordion.module.css';

interface SelectionOption {
  id: string;
  label: string;
  subtitle?: string;
}

interface SelectionAccordionProps {
  label: string;
  value: string;
  options: SelectionOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  groupBySubtitle?: boolean; // Group options by subtitle
}

export const SelectionAccordion = ({
  label,
  value,
  options,
  placeholder = 'Select an option',
  onChange,
  allowEmpty = false,
  emptyLabel = 'None',
  groupBySubtitle = false,
}: SelectionAccordionProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.id === value);
  const displayText = selectedOption
    ? `${selectedOption.label}${selectedOption.subtitle ? ` (${selectedOption.subtitle})` : ''}`
    : placeholder;

  const handleSelect = (optionId: string) => {
    onChange(optionId);
    setIsOpen(false);
  };

  // Group options by subtitle if requested
  const groupedOptions = groupBySubtitle
    ? options.reduce((acc, option) => {
        const group = option.subtitle || 'Other';
        if (!acc[group]) {
          acc[group] = [];
        }
        acc[group].push(option);
        return acc;
      }, {} as Record<string, SelectionOption[]>)
    : null;

  const sortedGroups = groupedOptions ? Object.keys(groupedOptions).sort() : [];

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.accordionButton}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>
          {label}
          {selectedOption && (
            <span className={styles.selectedValue}>: {displayText}</span>
          )}
          {!selectedOption && (
            <span className={styles.placeholderValue}>{placeholder}</span>
          )}
        </span>
        <span className={`${styles.accordionChevron} ${isOpen ? styles.expanded : ''}`}>
          &#9662;
        </span>
      </button>
      {isOpen && (
        <div className={styles.accordionContent}>
          <div className={styles.optionList}>
            {allowEmpty && (
              <button
                type="button"
                className={`${styles.option} ${!value ? styles.selected : ''}`}
                onClick={() => handleSelect('')}
              >
                <span className={styles.optionLabel}>{emptyLabel}</span>
              </button>
            )}

            {/* Grouped rendering */}
            {groupBySubtitle && groupedOptions ? (
              sortedGroups.map((group) => (
                <div key={group} className={styles.optionGroup}>
                  <div className={styles.groupHeader}>{group}</div>
                  {groupedOptions[group].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`${styles.option} ${styles.groupedOption} ${value === option.id ? styles.selected : ''}`}
                      onClick={() => handleSelect(option.id)}
                    >
                      <span className={styles.optionLabel}>{option.label}</span>
                    </button>
                  ))}
                </div>
              ))
            ) : (
              /* Flat rendering */
              options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`${styles.option} ${value === option.id ? styles.selected : ''}`}
                  onClick={() => handleSelect(option.id)}
                >
                  <span className={styles.optionLabel}>{option.label}</span>
                  {option.subtitle && (
                    <span className={styles.optionSubtitle}>({option.subtitle})</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
