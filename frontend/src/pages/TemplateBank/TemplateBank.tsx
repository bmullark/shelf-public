import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TemplateBrowser } from '../../components/TemplateBrowser';
import { TemplateCustomizer } from '../../components/TemplateCustomizer';
import { useCreateTaskMutation } from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import type { ItemTemplate, ItemTemplateMetadata } from '@indy-kitty/shared';
import styles from './TemplateBank.module.css';

export const TemplateBank = () => {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const [createTask] = useCreateTaskMutation();

  const [selectedTemplate, setSelectedTemplate] = useState<ItemTemplate | null>(null);
  const [showCustomizer, setShowCustomizer] = useState(false);

  const handleSelectTemplate = (template: ItemTemplate) => {
    setSelectedTemplate(template);
    setShowCustomizer(true);
  };

  const handleConfirmTemplate = async (customMetadata: ItemTemplateMetadata, customTitle?: string) => {
    if (!selectedTemplate || !user) return;

    try {
      await createTask({
        title: customTitle || selectedTemplate.title,
        description: selectedTemplate.description,
        templateRef: selectedTemplate._id,
        metadata: customMetadata,
        assignees: [user._id],
        state: 'todo',
      }).unwrap();

      setShowCustomizer(false);
      setSelectedTemplate(null);

      // Navigate to tasks list to see the new task
      navigate('/tasks');
    } catch (error) {
      console.error('Failed to create task from template:', error);
    }
  };

  const handleCreateCustom = () => {
    navigate('/tasks/new');
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Task Templates</h1>
          <p className={styles.subtitle}>
            Browse and select from templates to quickly create tasks
          </p>
        </div>
      </div>

      <div className={styles.content}>
        <TemplateBrowser
          onSelectTemplate={handleSelectTemplate}
          onCreateCustom={handleCreateCustom}
        />
      </div>

      {selectedTemplate && (
        <TemplateCustomizer
          template={selectedTemplate}
          isOpen={showCustomizer}
          onClose={() => {
            setShowCustomizer(false);
            setSelectedTemplate(null);
          }}
          onConfirm={handleConfirmTemplate}
        />
      )}
    </div>
  );
};

export default TemplateBank;
