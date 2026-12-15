import React from 'react';
import { Modal, Button } from '@indy-kitty/ui-primitives';

// Modal renders its own full scrim + centered dialog (cardMode: single).
export const Confirm = () => (
  <Modal visible title="Delete this list?" onClose={() => {}}>
    <div style={{ color: '#c4b5fd', fontSize: 14, lineHeight: 1.5, marginBottom: 20 }}>
      This can't be undone. All 12 tasks in “Weekly groceries” will be permanently removed.
    </div>
    <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
      <Button variant="ghost" onPress={() => {}}>Cancel</Button>
      <Button variant="danger" onPress={() => {}}>Delete</Button>
    </div>
  </Modal>
);
