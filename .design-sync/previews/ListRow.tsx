import React from 'react';
import { ListRow } from '@indy-kitty/ui-primitives';
import { Bell, Palette, Trash2 } from 'lucide-react';

// ListRows read as a settings/list group — stage several on one dark surface.
// Flex column with stretched children so each row fills the group width —
// otherwise the RNW row shrinks to content and trailing values don't right-align.
const Group = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#1e1b4b', padding: '4px 16px', borderRadius: 16, width: 340, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
    {children}
  </div>
);

export const Navigation = () => (
  <Group>
    <ListRow title="Notifications" subtitle="Push, email, in-app" leading={<Bell size={20} color="#a78bfa" />} showChevron onPress={() => {}} />
    <ListRow title="Appearance" subtitle="Theme, text size" leading={<Palette size={20} color="#a78bfa" />} showChevron onPress={() => {}} />
  </Group>
);

export const WithTrailing = () => (
  <Group>
    <ListRow title="Theme" trailing={<span style={{ color: '#c4b5fd', fontSize: 14 }}>Dark</span>} onPress={() => {}} />
    <ListRow title="Language" trailing={<span style={{ color: '#c4b5fd', fontSize: 14 }}>English</span>} onPress={() => {}} />
  </Group>
);

export const Destructive = () => (
  <Group>
    <ListRow title="Delete list" destructive leading={<Trash2 size={20} color="#ec4899" />} onPress={() => {}} />
  </Group>
);
