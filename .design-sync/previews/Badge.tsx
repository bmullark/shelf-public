import React from 'react';
import { Badge } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', maxWidth: 360 }}>
    {children}
  </div>
);

export const Variants = () => (
  <Stage>
    <Badge label="Default" />
    <Badge variant="primary" label="Primary" />
    <Badge variant="success" label="Done" />
    <Badge variant="warning" label="Due soon" />
    <Badge variant="error" label="Overdue" />
    <Badge variant="info" label="Info" />
  </Stage>
);

export const Sizes = () => (
  <Stage>
    <Badge size="small" variant="primary" label="Small" />
    <Badge size="medium" variant="primary" label="Medium" />
  </Stage>
);
