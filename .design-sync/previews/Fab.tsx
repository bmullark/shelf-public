import React from 'react';
import { Fab } from '@indy-kitty/ui-primitives';
import { Plus, Pencil } from 'lucide-react';

// Fab is position:absolute (anchored bottom-right of its screen) — stage it in a
// relative, clipped container so it sits in-frame like it would on a screen.
const Screen = ({ children }: { children: React.ReactNode }) => (
  <div style={{ position: 'relative', width: 260, height: 180, background: '#1e1b4b', borderRadius: 16, overflow: 'hidden' }}>
    {children}
  </div>
);

export const Default = () => (
  <Screen>
    <Fab accessibilityLabel="Add item" onPress={() => {}}>
      <Plus size={26} color="#f5f3ff" />
    </Fab>
  </Screen>
);

export const Edit = () => (
  <Screen>
    <Fab accessibilityLabel="Edit" onPress={() => {}} size={48}>
      <Pencil size={22} color="#f5f3ff" />
    </Fab>
  </Screen>
);
