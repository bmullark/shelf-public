import React from 'react';
import { IconButton } from '@indy-kitty/ui-primitives';
import { Plus, Settings, Bell, Trash2 } from 'lucide-react';

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'inline-flex', gap: 12, alignItems: 'center' }}>
    {children}
  </div>
);

export const Variants = () => (
  <Stage>
    <IconButton variant="plain" accessibilityLabel="Add" onPress={() => {}}>
      <Plus size={22} color="#f5f3ff" />
    </IconButton>
    <IconButton variant="filled" accessibilityLabel="Settings" onPress={() => {}}>
      <Settings size={22} color="#f5f3ff" />
    </IconButton>
    <IconButton variant="filled" accessibilityLabel="Notifications" onPress={() => {}}>
      <Bell size={22} color="#a78bfa" />
    </IconButton>
  </Stage>
);

export const Disabled = () => (
  <Stage>
    <IconButton disabled accessibilityLabel="Delete" onPress={() => {}}>
      <Trash2 size={22} color="#f5f3ff" />
    </IconButton>
  </Stage>
);
