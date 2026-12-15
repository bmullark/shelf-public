import { useState } from 'react';
import { useDeleteAppointmentMutation, useGetClientAppointmentsQuery } from '@indy-kitty/shared';
import { Card, uiStyles as ui, confirmDialog } from '../../ui';
import { ScheduleAppointmentModal } from './ScheduleAppointmentModal';
import { formatDateTime } from './format';
import styles from './Clients.module.css';

export const AppointmentsCard = ({ clientId, clientName }: { clientId: string; clientName: string }) => {
  const { data } = useGetClientAppointmentsQuery(clientId);
  const [deleteAppointment] = useDeleteAppointmentMutation();
  const [scheduling, setScheduling] = useState(false);
  const now = Date.now();
  const upcoming = (data?.appointments ?? []).filter((a) => Number(a.startTime) >= now);

  return (
    <Card
      title="Appointments"
      action={
        <button type="button" className={ui.linkButton} onClick={() => setScheduling(true)}>
          + Schedule
        </button>
      }
    >
      {upcoming.length === 0 && <p className={ui.muted}>Nothing booked.</p>}
      <ul className={styles.list}>
        {upcoming.map((a) => (
          <li key={a._id} className={styles.listItem}>
            <div>
              <div className={styles.itemTitle}>{formatDateTime(a.startTime ?? '')}</div>
              <span className={ui.muted}>
                {a.title}
                {a.metadata?.appointment?.durationMinutes ? ` · ${a.metadata.appointment.durationMinutes} min` : ''}
                {a.metadata?.appointment?.location ? ` · ${a.metadata.appointment.location}` : ''}
              </span>
            </div>
            <button
              type="button"
              className={ui.linkButton}
              onClick={async () => {
                if (await confirmDialog({ title: 'Cancel this appointment?', confirmLabel: 'Cancel appointment', destructive: true })) deleteAppointment(a._id);
              }}
            >
              Cancel
            </button>
          </li>
        ))}
      </ul>
      {scheduling && <ScheduleAppointmentModal clientId={clientId} clientName={clientName} onClose={() => setScheduling(false)} />}
    </Card>
  );
};
