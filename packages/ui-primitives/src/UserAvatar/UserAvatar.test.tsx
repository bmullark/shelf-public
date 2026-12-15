import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { UserAvatar } from './UserAvatar';
import { MemberAvatars } from '../MemberAvatars/MemberAvatars';

describe('UserAvatar', () => {
  it('shows initials when there is no image', () => {
    render(<UserAvatar user={{ _id: '1', name: 'Ada Lovelace' }} />);
    expect(screen.getByText('AL')).toBeTruthy();
  });

  it('uses the first two letters for a single-word name', () => {
    render(<UserAvatar user={{ _id: '1', name: 'Madonna' }} />);
    expect(screen.getByText('MA')).toBeTruthy();
  });
});

describe('MemberAvatars', () => {
  it('renders an overflow count beyond max', () => {
    const members = [
      { _id: '1', name: 'A B' },
      { _id: '2', name: 'C D' },
      { _id: '3', name: 'E F' },
      { _id: '4', name: 'G H' },
    ];
    render(<MemberAvatars members={members} max={2} />);
    expect(screen.getByText('+2')).toBeTruthy();
  });

  it('renders nothing when there are no populated members', () => {
    const { toJSON } = render(<MemberAvatars members={['justanid']} />);
    expect(toJSON()).toBeNull();
  });
});
