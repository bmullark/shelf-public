import React from 'react';
import { MemberAvatars } from '@indy-kitty/ui-primitives';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', flexDirection: 'column', gap: 20 }}>
    {children}
  </div>
);

const team = [
  { _id: '1', name: 'Ada Lovelace' },
  { _id: '2', name: 'Grace Hopper' },
  { _id: '3', name: 'Alan Turing' },
  { _id: '4', name: 'Katherine Johnson' },
  { _id: '5', name: 'Linus Torvalds' },
];

export const WithOverflow = () => (
  <Stage>
    <MemberAvatars members={team} max={3} />
  </Stage>
);

export const Few = () => (
  <Stage>
    <MemberAvatars members={team.slice(0, 2)} />
  </Stage>
);
