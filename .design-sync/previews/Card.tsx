import React from 'react';
import { Card } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexDirection: 'column', gap: 16, width: 300 }}>
    {children}
  </div>
);

const Body = ({ title, meta }: { title: string; meta: string }) => (
  <>
    <div style={{ color: '#f5f3ff', fontSize: 15, fontWeight: 600 }}>{title}</div>
    <div style={{ color: '#c4b5fd', fontSize: 13, marginTop: 4 }}>{meta}</div>
  </>
);

export const Variants = () => (
  <Stage>
    <Card><Body title="Groceries" meta="12 items · updated today" /></Card>
    <Card variant="elevated"><Body title="Push day" meta="6 exercises · elevated" /></Card>
    <Card variant="outlined"><Body title="Reading list" meta="3 books · outlined" /></Card>
  </Stage>
);
