import { ButtonHTMLAttributes, forwardRef, ReactNode } from 'react';
import { cx } from './cx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  iconOnly?: boolean;
}

/**
 * Button classes for elements that aren't <button>, such as a router <Link>
 * that should look like one: `<Link className={buttonClass({ variant: 'soft' })}>`.
 */
export const buttonClass = ({
  variant = 'primary',
  size = 'md',
  fullWidth,
  iconOnly,
}: ButtonStyleOptions = {}): string =>
  cx(
    styles.button,
    styles[variant],
    size !== 'md' && styles[size],
    fullWidth && styles.fullWidth,
    iconOnly && styles.icon,
  );

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, fullWidth, iconOnly, loading, icon, className, children, disabled, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClass({ variant, size, fullWidth, iconOnly }), className)}
      {...rest}
    >
      {loading ? <span className={styles.spinner} aria-hidden /> : icon}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

interface IconButtonProps extends Omit<ButtonProps, 'iconOnly' | 'children' | 'icon'> {
  /** Required: icon-only buttons need a name for screen readers */
  label: string;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, variant = 'ghost', children, ...rest }, ref) => (
    <Button ref={ref} variant={variant} iconOnly aria-label={label} title={label} {...rest}>
      {children}
    </Button>
  ),
);
IconButton.displayName = 'IconButton';
