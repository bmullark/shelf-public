import React from 'react';
import { BottomSheet, Button } from '@indy-kitty/ui-primitives';

// BottomSheet slides up from the bottom over a dimmed scrim (cardMode: single).
export const Default = () => (
  <BottomSheet visible title="Add item" onClose={() => {}}>
    <div style={{ color: '#c4b5fd', fontSize: 14, lineHeight: 1.5, marginBottom: 16 }}>
      Quickly add a task, a grocery item, or an exercise to this list.
    </div>
    <Button fullWidth onPress={() => {}}>Add to list</Button>
  </BottomSheet>
);
