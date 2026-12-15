import { useState } from 'react';
import { NUDGE_TEMPLATES, PLAN_NOTE_MAX, type NudgeTemplate } from '@indy-kitty/shared';
import { Button, Card, ChipGroup, Field, TextArea } from '../../components/ui';
import { circleStyles } from '../../components/circle';

interface EncourageCardProps {
  name: string;
  nudgedToday: boolean;
  sending: boolean;
  onNote: (text: string) => Promise<boolean>;
  onNudge: (template: NudgeTemplate) => Promise<boolean>;
}

/** Leave a short note on their day, or send one of the gentle nudges (one a day). */
export const EncourageCard = ({ name, nudgedToday, sending, onNote, onNudge }: EncourageCardProps) => {
  const [text, setText] = useState('');
  const [template, setTemplate] = useState<NudgeTemplate | null>(null);

  return (
    <Card title={`Encourage ${name}`}>
      <Field label="Leave a note on their day" hint={`${text.length}/${PLAN_NOTE_MAX}`}>
        {(control) => <TextArea {...control} value={text} maxLength={PLAN_NOTE_MAX} rows={2} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <div className={circleStyles.actions}>
        <Button size="sm" disabled={!text.trim()} loading={sending} onClick={async () => (await onNote(text.trim())) && setText('')}>
          Leave note
        </Button>
      </div>
      <ChipGroup
        label="Nudge"
        options={NUDGE_TEMPLATES.map((t) => ({ value: t.key, label: t.label }))}
        value={template}
        onChange={setTemplate}
      />
      <div className={circleStyles.actions}>
        <Button size="sm" variant="secondary" disabled={!template || nudgedToday} onClick={async () => template && (await onNudge(template)) && setTemplate(null)}>
          {nudgedToday ? 'Nudged today' : 'Send nudge'}
        </Button>
      </div>
    </Card>
  );
};
