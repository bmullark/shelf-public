import React from 'react';
import { Accordion } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexDirection: 'column', gap: 14, width: 340 }}>
    {children}
  </div>
);

const Content = () => (
  <div style={{ color: '#c4b5fd', fontSize: 14, lineHeight: 1.5 }}>
    Set a recurrence, add reminders, and choose who can edit this list.
  </div>
);

export const Expanded = () => (
  <Stage>
    <Accordion title="Advanced options" defaultExpanded><Content /></Accordion>
  </Stage>
);

export const Collapsed = () => (
  <Stage>
    <Accordion title="Advanced options"><Content /></Accordion>
  </Stage>
);
