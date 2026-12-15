import { uiStyles as ui } from '../../ui';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import { SessionTabs } from './SessionTabs';
import { SectionDropZone } from './SectionDropZone';
import styles from './Builder.module.css';

export const SessionCanvas = () => {
  const { session, dispatch } = useProgrammeBuilder();
  return (
    <div className={styles.canvas}>
      <SessionTabs />
      <label className={styles.sessionName}>
        <span className={ui.muted}>Session name</span>
        <input
          className={ui.search}
          value={session.title}
          onChange={(e) => dispatch({ type: 'renameSession', key: session.key, title: e.target.value })}
        />
      </label>
      {session.sections.map((section) => (
        <SectionDropZone key={section.type} section={section} />
      ))}
    </div>
  );
};
