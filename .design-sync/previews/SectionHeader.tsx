import React from 'react';
import { SectionHeader } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, width: 320 }}>
    {children}
  </div>
);

export const WithAction = () => (
  <Stage>
    <SectionHeader title="Your lists" action={{ label: 'See all', onPress: () => {} }} />
  </Stage>
);

export const Plain = () => (
  <Stage>
    <SectionHeader title="Recently updated" />
  </Stage>
);
