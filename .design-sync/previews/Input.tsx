import React from 'react';
import { Input } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexDirection: 'column', gap: 16, width: 320 }}>
    {children}
  </div>
);

export const WithLabel = () => (
  <Stage>
    <Input label="List name" placeholder="e.g. Weekly groceries" />
  </Stage>
);

export const Filled = () => (
  <Stage>
    <Input label="List name" defaultValue="Weekly groceries" />
  </Stage>
);

export const WithError = () => (
  <Stage>
    <Input label="Email" defaultValue="not-an-email" error="Enter a valid email address" />
  </Stage>
);
