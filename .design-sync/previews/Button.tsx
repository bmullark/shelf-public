import React from 'react';
import { Button } from '@indy-kitty/ui-primitives';

// Shelf is a dark, purple design system — its buttons carry light text meant to
// sit on the app's deep-purple surface, so each cell is framed on that surface.
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      background: '#1e1b4b',
      padding: 24,
      borderRadius: 16,
      display: 'inline-flex',
      flexWrap: 'wrap',
      gap: 12,
      alignItems: 'center',
    }}
  >
    {children}
  </div>
);

export const Primary = () => (
  <Frame>
    <Button onPress={() => {}}>Add to list</Button>
  </Frame>
);

export const Variants = () => (
  <Frame>
    <Button variant="primary" onPress={() => {}}>Primary</Button>
    <Button variant="secondary" onPress={() => {}}>Secondary</Button>
    <Button variant="danger" onPress={() => {}}>Delete</Button>
    <Button variant="ghost" onPress={() => {}}>Ghost</Button>
  </Frame>
);

export const Sizes = () => (
  <Frame>
    <Button size="small" onPress={() => {}}>Small</Button>
    <Button size="medium" onPress={() => {}}>Medium</Button>
    <Button size="large" onPress={() => {}}>Large</Button>
  </Frame>
);

export const States = () => (
  <Frame>
    <Button disabled onPress={() => {}}>Disabled</Button>
    <Button loading onPress={() => {}}>Saving…</Button>
    <Button fullWidth onPress={() => {}}>Full width</Button>
  </Frame>
);
