import { useState } from 'react';
import { useSearchItemTemplatesQuery, useGetPopularItemTemplatesQuery } from '@indy-kitty/shared';
import type { ItemTemplate, ItemCategory } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './TemplateBrowser.module.css';

interface TemplateBrowserProps {
  category?: ItemCategory | 'all';
  onSelectTemplate: (template: ItemTemplate) => void;
  onCreateCustom?: () => void;
}

export const TemplateBrowser = ({ category = 'all', onSelectTemplate, onCreateCustom }: TemplateBrowserProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'all'>(category);

  // Use search if query exists, otherwise show popular
  const { data: searchData, isLoading: isSearching } = useSearchItemTemplatesQuery(
    { query: searchQuery, category: selectedCategory !== 'all' ? selectedCategory : undefined, limit: 20 },
    { skip: searchQuery.length < 2 }
  );

  const { data: popularData, isLoading: isLoadingPopular } = useGetPopularItemTemplatesQuery(
    { category: selectedCategory !== 'all' ? selectedCategory : undefined, limit: 20 },
    { skip: searchQuery.length >= 2 }
  );

  const templates = searchQuery.length >= 2 ? searchData?.templates : popularData?.templates;
  const isLoading = searchQuery.length >= 2 ? isSearching : isLoadingPopular;

  const categories: Array<{ value: ItemCategory | 'all'; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'exercise', label: 'Exercises' },
    { value: 'chore', label: 'Chores' },
    { value: 'shopping-item', label: 'Shopping' },
    { value: 'project-task', label: 'Projects' },
    { value: 'general', label: 'General' },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.searchSection}>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Search templates..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className={styles.categoryTabs}>
        {categories.map((cat) => (
          <button
            key={cat.value}
            className={`${styles.categoryTab} ${selectedCategory === cat.value ? styles.active : ''}`}
            onClick={() => setSelectedCategory(cat.value)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className={styles.templateList}>
        {isLoading && (
          <div className={styles.loading}>Loading templates...</div>
        )}

        {!isLoading && templates && templates.length === 0 && (
          <div className={styles.empty}>
            <p>No templates found</p>
            {onCreateCustom && (
              <button className={cx(buttonClass({ variant: 'primary' }), styles.createButton)} onClick={onCreateCustom}>
                New task
              </button>
            )}
          </div>
        )}

        {!isLoading && templates && templates.map((template) => (
          <div
            key={template._id}
            className={styles.templateCard}
            onClick={() => onSelectTemplate(template)}
          >
            <div className={styles.templateHeader}>
              <h3 className={styles.templateTitle}>{template.title}</h3>
              <span className={`${styles.categoryBadge} ${styles[`category${template.category}`]}`}>
                {template.category}
              </span>
            </div>

            {template.description && (
              <p className={styles.templateDescription}>{template.description}</p>
            )}

            {template.tags && template.tags.length > 0 && (
              <div className={styles.tags}>
                {template.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className={styles.tag}>
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {template.defaultMetadata && (
              <div className={styles.metadata}>
                {template.defaultMetadata.sets && (
                  <span>{template.defaultMetadata.sets} sets</span>
                )}
                {template.defaultMetadata.reps && (
                  <span>× {template.defaultMetadata.reps} reps</span>
                )}
                {template.defaultMetadata.duration && (
                  <span>{template.defaultMetadata.duration}s</span>
                )}
                {template.defaultMetadata.equipment && (
                  <span className={styles.equipment}>{template.defaultMetadata.equipment}</span>
                )}
              </div>
            )}

            {template.usageCount > 0 && (
              <div className={styles.usageCount}>
                Used {template.usageCount} time{template.usageCount > 1 ? 's' : ''}
              </div>
            )}
          </div>
        ))}
      </div>

      {onCreateCustom && (
        <div className={styles.footer}>
          <button className={cx(buttonClass({ variant: 'secondary' }), styles.customButton)} onClick={onCreateCustom}>
            + New task
          </button>
        </div>
      )}
    </div>
  );
};
