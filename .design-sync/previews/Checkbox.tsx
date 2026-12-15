import React from 'react';
import { Checkbox } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexDirection: 'column', gap: 14, minWidth: 220 }}>
    {children}
  </div>
);

export const Checked = () => {
  const [v, setV] = React.useState(true);
  return <Stage><Checkbox checked={v} onChange={setV} label="Remind me daily" /></Stage>;
};

export const Unchecked = () => {
  const [v, setV] = React.useState(false);
  return <Stage><Checkbox checked={v} onChange={setV} label="Add to today" /></Stage>;
};

export const Sizes = () => {
  const [v, setV] = React.useState(true);
  return (
    <Stage>
      <Checkbox checked={v} onChange={setV} size="small" label="Small" />
      <Checkbox checked={v} onChange={setV} size="medium" label="Medium" />
      <Checkbox checked={v} onChange={setV} size="large" label="Large" />
    </Stage>
  );
};

export const Disabled = () => (
  <Stage>
    <Checkbox checked onChange={() => {}} disabled label="Locked (checked)" />
    <Checkbox checked={false} onChange={() => {}} disabled label="Locked (unchecked)" />
  </Stage>
);
