import React from 'react';
import { EmptyState } from '@indy-kitty/ui-primitives';
import { Inbox, Search } from 'lucide-react';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#1e1b4b', borderRadius: 16, width: 360, maxWidth: '100%' }}>
    {children}
  </div>
);

export const WithAction = () => (
  <Frame>
    <EmptyState
      icon={<Inbox size={48} color="#a78bfa" />}
      title="No lists yet"
      message="Create your first list to start tracking tasks, groceries, and workouts."
      action={{ label: 'Create a list', onPress: () => {} }}
    />
  </Frame>
);

export const TitleOnly = () => (
  <Frame>
    <EmptyState title="You're all caught up" />
  </Frame>
);

export const NoResults = () => (
  <Frame>
    <EmptyState
      icon={<Search size={48} color="#a78bfa" />}
      title="No matches"
      message="Try a different search term or clear your filters."
    />
  </Frame>
);
