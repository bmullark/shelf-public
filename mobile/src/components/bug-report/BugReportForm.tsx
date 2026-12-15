import React from 'react';
import { ChipGroup, FormSection, TextField } from '../form';
import { SEVERITY_OPTIONS, BUG_TITLE_MAX, type BugReportDraft } from '@indy-kitty/shared';

interface BugReportFormProps {
  draft: BugReportDraft;
  onChange: (patch: Partial<BugReportDraft>) => void;
}

const SEVERITY_CHIPS = SEVERITY_OPTIONS.map((o) => ({ value: o.value, label: o.label }));

export const BugReportForm: React.FC<BugReportFormProps> = ({ draft, onChange }) => {
  const severityHint = SEVERITY_OPTIONS.find((o) => o.value === draft.severity)?.hint;
  return (
    <FormSection title="What happened">
      <TextField
        label="What went wrong?"
        required
        value={draft.title}
        maxLength={BUG_TITLE_MAX}
        onChangeText={(title) => onChange({ title })}
        placeholder="e.g. The calendar is blank on Sundays"
        autoFocus
      />
      <TextField
        label="What were you doing?"
        value={draft.description}
        maxLength={5000}
        multiline
        onChangeText={(description) => onChange({ description })}
        placeholder="The steps just before it happened"
      />
      <TextField label="What did you expect?" value={draft.expected} maxLength={2000} multiline onChangeText={(expected) => onChange({ expected })} />
      <ChipGroup label="How much does it matter?" options={SEVERITY_CHIPS} selected={draft.severity} onSelect={(severity) => onChange({ severity })} hint={severityHint} />
    </FormSection>
  );
};
