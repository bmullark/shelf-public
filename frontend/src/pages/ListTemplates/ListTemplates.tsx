import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { BackLink } from '../../components/ui';
import { useGetListTemplatesQuery } from '@indy-kitty/shared';
import { HouseholdChoresWizard } from '../../components/HouseholdChoresWizard';
import styles from './ListTemplates.module.css';

export const ListTemplates = () => {
  const navigate = useNavigate();
  const { type } = useParams<{ type?: string }>();
  const { data, isLoading, error } = useGetListTemplatesQuery();

  // If a template type is specified, render the appropriate wizard
  if (type === 'household-chores') {
    return <HouseholdChoresWizard onClose={() => navigate('/list-templates')} />;
  }

  // Unknown template types go back to browsing (UX audit F4: redirect, don't navigate during render)
  if (type) {
    return <Navigate to="/list-templates" replace />;
  }

  const templates = data?.templates || [];

  if (isLoading) {
    return <div className={styles.loading}>Loading templates...</div>;
  }

  if (error) {
    return <div className={styles.error}>Error loading templates</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTop}>
          <BackLink fallback="/lists" fallbackLabel="Lists" className={styles.backLink} />
        </div>
        <h1>List Templates</h1>
        <p className={styles.subtitle}>
          Start with a pre-built list to save time and stay organized
        </p>
      </div>

      {templates.length === 0 ? (
        <div className={styles.empty}>
          <p>No templates available yet.</p>
        </div>
      ) : (
        <div className={styles.templateGrid}>
          {templates.map((template) => (
            <button
              key={template.type}
              className={styles.templateCard}
              onClick={() => navigate(`/list-templates/${template.type}`)}
            >
              <div className={styles.templateIcon}>{template.icon}</div>
              <h3 className={styles.templateName}>{template.name}</h3>
              <p className={styles.templateDescription}>{template.description}</p>
              {template.supportsSharing && (
                <div className={styles.sharingBadge}>
                  Supports sharing
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      <div className={styles.orDivider}>
        <span>or</span>
      </div>

      <div className={styles.createCustom}>
        <Link to="/lists" className={styles.customLink}>
          Create a custom list from scratch
        </Link>
      </div>
    </div>
  );
};

export default ListTemplates;
