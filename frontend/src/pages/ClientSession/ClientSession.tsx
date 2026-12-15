import { useParams } from 'react-router-dom';
import { useGetClientSessionQuery } from '@indy-kitty/shared';
import { uiStyles as ui, BackLink } from '../../components/ui';
import { SessionBreakdown } from '../../components/coaching/session';

export const ClientSession = () => {
  const { clientId = '', sessionId = '' } = useParams();
  const query = useGetClientSessionQuery({ clientId, sessionId }, { skip: !sessionId });
  return (
    <SessionBreakdown
      query={query}
      back={<BackLink fallback={`/clients/${clientId}`} fallbackLabel="Client" className={ui.linkButton} />}
      notesTitle="Client notes"
    />
  );
};
