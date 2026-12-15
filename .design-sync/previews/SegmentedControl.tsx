import React from 'react';
import { SegmentedControl } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexDirection: 'column', gap: 16, width: 320 }}>
    {children}
  </div>
);

export const ThreeOptions = () => {
  const [v, setV] = React.useState('list');
  return (
    <Stage>
      <SegmentedControl
        value={v}
        onChange={setV}
        options={[
          { label: 'List', value: 'list' },
          { label: 'Board', value: 'board' },
          { label: 'Calendar', value: 'calendar' },
        ]}
      />
    </Stage>
  );
};

export const TwoOptions = () => {
  const [v, setV] = React.useState('active');
  return (
    <Stage>
      <SegmentedControl
        value={v}
        onChange={setV}
        options={[
          { label: 'Active', value: 'active' },
          { label: 'Done', value: 'done' },
        ]}
      />
    </Stage>
  );
};
