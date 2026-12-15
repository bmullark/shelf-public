import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ChipGroup,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Input,
  LoadingState,
  Modal,
  Select,
  StatGrid,
  StatTile,
  TextArea,
} from '../../components/ui';
import styles from './ThemeLab.module.css';

const ROLE_SWATCHES = ['bg', 'surface', 'surface-raised', 'surface-sunken', 'border-strong', 'text', 'text-muted', 'text-subtle', 'accent', 'accent-soft', 'danger', 'success', 'warning'];
const DAYS = [
  { value: 'mon', label: 'Mon' },
  { value: 'tue', label: 'Tue' },
  { value: 'wed', label: 'Wed' },
  { value: 'thu', label: 'Thu' },
];

/** Every kit component in one place, drawn with the live theme. */
export const Gallery = () => {
  const [days, setDays] = useState<string[]>(['tue']);
  const [open, setOpen] = useState(false);
  const toggle = (d: string) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <div className={styles.gallery}>
      <Card title="Type">
        <h1 className={styles.flush}>Today</h1>
        <h2>Your week</h2>
        <h3>Groceries</h3>
        <p>Body text reads like this. Plan the week, then tick things off.</p>
        <p className={styles.muted}>Muted text for hints and timestamps.</p>
      </Card>

      <Card title="Buttons">
        <div className={styles.wrap}>
          <Button icon={<Plus size={16} />}>New task</Button>
          <Button variant="secondary">Cancel</Button>
          <Button variant="soft">Plan my day</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="danger">Delete</Button>
          <Button variant="link">View all</Button>
        </div>
        <div className={styles.wrap}>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <IconButton label="Delete" variant="secondary">
            <Trash2 size={16} />
          </IconButton>
        </div>
      </Card>

      <Card title="Chips and badges">
        <ChipGroup label="Days" options={DAYS} value={days} onChange={toggle} />
        <div className={styles.wrap}>
          <Badge>Shopping</Badge>
          <Badge tone="accent">Today</Badge>
          <Badge tone="success">Done</Badge>
          <Badge tone="warning">Due soon</Badge>
          <Badge tone="danger">Overdue</Badge>
        </div>
      </Card>

      <Card title="Form">
        <div className={styles.stack}>
          <Field label="Title" hint="Keep it short">
            {(p) => <Input {...p} placeholder="Buy milk" />}
          </Field>
          <Field label="List" error="Pick a list">
            {(p) => (
              <Select {...p} defaultValue="">
                <option value="">Choose…</option>
                <option>Groceries</option>
              </Select>
            )}
          </Field>
          <Field label="Notes">{(p) => <TextArea {...p} placeholder="Anything else?" />}</Field>
          <Checkbox label="Repeat weekly" defaultChecked />
        </div>
      </Card>

      <Card title="Rows" flush>
        {['Buy milk', 'Call the plumber', 'Book flights'].map((t, i) => (
          <div key={t} className={styles.row}>
            <Checkbox label={t} defaultChecked={i === 0} />
            <Badge tone={i === 2 ? 'danger' : 'neutral'}>{i === 2 ? 'Overdue' : 'Home'}</Badge>
          </div>
        ))}
      </Card>

      <StatGrid>
        <StatTile label="Done this week" value={12} hint="+3 on last week" />
        <StatTile label="Streak" value="5 days" />
      </StatGrid>

      <Card title="States">
        <EmptyState title="Nothing planned yet" action={<Button size="sm">Plan my day</Button>}>
          Pick a few tasks for today.
        </EmptyState>
        <LoadingState />
        <ErrorState message="Couldn't load your lists." onRetry={() => undefined} />
      </Card>

      <Card title="Dialog" action={<Button size="sm" onClick={() => setOpen(true)}>Open</Button>}>
        <p className={styles.muted}>Dialogs use the raised surface, the dialog radius and the overlay shadow.</p>
      </Card>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Delete list?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              Delete
            </Button>
          </>
        }
      >
        The list and its 12 tasks will be removed.
      </Modal>

      <Card title="Colour roles">
        <div className={styles.swatches}>
          {ROLE_SWATCHES.map((name) => (
            <div key={name} className={styles.swatch}>
              <span style={{ background: `var(--${name})` }} />
              <code>--{name}</code>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
