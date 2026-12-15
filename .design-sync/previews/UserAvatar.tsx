import React from 'react';
import { UserAvatar } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', gap: 16, alignItems: 'center' }}>
    {children}
  </div>
);

export const Sizes = () => (
  <Stage>
    <UserAvatar user={{ _id: '1', name: 'Ada Lovelace' }} size="small" />
    <UserAvatar user={{ _id: '2', name: 'Grace Hopper' }} size="medium" />
    <UserAvatar user={{ _id: '3', name: 'Alan Turing' }} size="large" />
  </Stage>
);

export const Initials = () => (
  <Stage>
    <UserAvatar user={{ _id: '4', name: 'Katherine Johnson' }} size="large" />
    <UserAvatar user={{ _id: '7', name: 'Linus' }} size="large" />
  </Stage>
);
