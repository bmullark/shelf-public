import React from 'react';
import { ScreenHeader, Badge } from '@indy-kitty/ui-primitives';

// Full-bleed header bar — stage it at phone width on the app background.
const Phone = ({ children }: { children: React.ReactNode }) => (
  <div style={{ width: 375, background: '#0f0a24', borderRadius: 16, overflow: 'hidden' }}>
    {children}
  </div>
);

export const WithBack = () => (
  <Phone>
    <ScreenHeader title="Push day" subtitle="Workout · 6 exercises" onBack={() => {}} />
  </Phone>
);

export const TitleOnly = () => (
  <Phone>
    <ScreenHeader title="Your lists" />
  </Phone>
);

export const WithRight = () => (
  <Phone>
    <ScreenHeader title="Groceries" onBack={() => {}} right={<Badge variant="primary" label="Shared" />} />
  </Phone>
);
