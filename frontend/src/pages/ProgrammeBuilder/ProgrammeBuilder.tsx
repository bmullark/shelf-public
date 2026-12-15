import { useParams } from 'react-router-dom';
import { uiStyles as ui } from '../../components/ui';
import { ProgrammeBuilderProvider, ProgrammeBuilderWorkspace } from '../../components/coaching/programme-builder';

export const ProgrammeBuilder = () => {
  const { listId } = useParams();
  return (
    <div className={ui.page}>
      {/* key: remount on navigation so a new/other programme starts from fresh state */}
      <ProgrammeBuilderProvider key={listId ?? 'new'} listId={listId ?? null}>
        <ProgrammeBuilderWorkspace />
      </ProgrammeBuilderProvider>
    </div>
  );
};
