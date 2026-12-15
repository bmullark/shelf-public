import { useNavigate, useLocation } from 'react-router-dom';
import { CreateTaskWizard } from '../../components/CreateTaskWizard';

export const CreateTask = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as { from?: string; title?: string; listId?: string; step?: 'details' } | null;
  const returnPath = state?.from || '/tasks';

  return (
    <CreateTaskWizard
      isOpen={true}
      onClose={() => navigate(returnPath)}
      onSuccess={() => navigate(returnPath)}
      initialTitle={state?.title}
      initialListId={state?.listId}
      initialStep={state?.step}
    />
  );
};

export default CreateTask;
