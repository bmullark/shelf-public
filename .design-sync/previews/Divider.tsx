import React from 'react';
import { Divider } from '@indy-kitty/ui-primitives';

export const Horizontal = () => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, width: 280 }}>
    <div style={{ color: '#ddd6fe', fontSize: 14 }}>Account</div>
    <Divider spacing={12} />
    <div style={{ color: '#ddd6fe', fontSize: 14 }}>Notifications</div>
    <Divider spacing={12} />
    <div style={{ color: '#ddd6fe', fontSize: 14 }}>Privacy</div>
  </div>
);

export const Vertical = () => (
  <div style={{ background: '#0f0a24', padding: 24, borderRadius: 16, display: 'flex', alignItems: 'stretch', height: 40, gap: 0 }}>
    <span style={{ color: '#ddd6fe', fontSize: 14, alignSelf: 'center' }}>Edit</span>
    <Divider orientation="vertical" spacing={16} />
    <span style={{ color: '#ddd6fe', fontSize: 14, alignSelf: 'center' }}>Share</span>
    <Divider orientation="vertical" spacing={16} />
    <span style={{ color: '#ddd6fe', fontSize: 14, alignSelf: 'center' }}>Delete</span>
  </div>
);
