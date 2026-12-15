import { useState } from 'react';
import { useCreateAppointmentMutation, type AppointmentKind } from '@indy-kitty/shared';
import { ModalShell } from '../../WorkoutBuilder/ModalShell';
import { Button } from '../../WorkoutBuilder/Button';
import { TextField } from '../../WorkoutBuilder/fields/TextField';
import { uiStyles as ui } from '../../ui';
import { localInputToIso } from './format';
import styles from './Clients.module.css';

const KINDS: { value: AppointmentKind; label: string }[] = [
  { value: 'session', label: 'PT session' },
  { value: 'assessment', label: 'Assessment' },
  { value: 'check_in', label: 'Check-in' },
  { value: 'consultation', label: 'Consultation' },
];
const DURATIONS = [30, 45, 60, 75, 90];

interface ScheduleAppointmentModalProps {
  clientId: string;
  clientName: string;
  onClose: () => void;
}

export const ScheduleAppointmentModal = ({ clientId, clientName, onClose }: ScheduleAppointmentModalProps) => {
  const [createAppointment, { isLoading }] = useCreateAppointmentMutation();
  const [start, setStart] = useState('');
  const [kind, setKind] = useState<AppointmentKind>('session');
  const [duration, setDuration] = useState(60);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleSave = async () => {
    setError('');
    try {
      await createAppointment({
        clientId,
        startTime: localInputToIso(start),
        kind,
        durationMinutes: duration,
        location: location.trim(),
        notes: notes.trim(),
      }).unwrap();
      onClose();
    } catch {
      setError('Could not schedule the appointment.');
    }
  };

  return (
    <ModalShell
      title={`Schedule with ${clientName}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth disabled={!start || isLoading} onClick={handleSave}>
            {isLoading ? 'Scheduling…' : 'Schedule'}
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        <label className={styles.fieldLabel}>
          Date & time
          <input className={styles.select} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <div className={styles.row2}>
          <label className={styles.fieldLabel}>
            Type
            <select className={styles.select} value={kind} onChange={(e) => setKind(e.target.value as AppointmentKind)}>
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.fieldLabel}>
            Duration
            <select className={styles.select} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d} min
                </option>
              ))}
            </select>
          </label>
        </div>
        <TextField label="Location" value={location} onChange={setLocation} optional placeholder="e.g. Studio 2" />
        <TextField label="Notes" value={notes} onChange={setNotes} optional multiline />
        <p className={ui.muted}>It appears in both your calendars and in the client’s daily plan for that day.</p>
        {error && <p className={ui.error}>{error}</p>}
      </div>
    </ModalShell>
  );
};
