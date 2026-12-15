import type { User } from '@indy-kitty/shared';
import styles from './UserAvatar.module.css';

interface UserAvatarProps {
  user: User | { _id: string; name: string; image_url?: string } | null;
  size?: 'small' | 'medium' | 'large';
  clickable?: boolean;
  onClick?: () => void;
  className?: string;
}

export const UserAvatar = ({
  user,
  size = 'medium',
  clickable = false,
  onClick,
  className = '',
}: UserAvatarProps) => {
  if (!user) {
    return null;
  }

  const getInitials = (name: string): string => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const initials = getInitials(user.name);
  const hasImage = user.image_url && user.image_url.trim().length > 0;

  const handleClick = () => {
    if (clickable && onClick) {
      onClick();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (clickable && onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      className={`
        ${styles.avatar}
        ${styles[size]}
        ${clickable ? styles.clickable : ''}
        ${className}
      `}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? `${user.name} profile` : user.name}
    >
      {hasImage ? (
        <img
          src={user.image_url}
          alt={user.name}
          className={styles.image}
        />
      ) : (
        <div className={styles.initials}>
          {initials}
        </div>
      )}
    </div>
  );
};
