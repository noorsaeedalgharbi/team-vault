import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--tv-brand-primary)] text-white hover:bg-[var(--tv-brand-primary-hover)] active:bg-[var(--tv-brand-primary-active)] shadow-sm',
  secondary:
    'bg-[var(--tv-brand-soft)] text-[var(--tv-brand-soft-text)] hover:bg-[#bae6fd] border border-[var(--tv-border-brand)]',
  outline:
    'bg-white text-[var(--tv-text-primary)] border border-[var(--tv-border-default)] hover:bg-[var(--tv-bg-muted)]',
  danger:
    'bg-[var(--tv-danger-bg)] text-[var(--tv-danger-text)] border border-[var(--tv-danger-border)] hover:bg-[#fee2e2]',
  ghost:
    'bg-transparent text-[var(--tv-text-secondary)] hover:bg-[var(--tv-bg-muted)] hover:text-[var(--tv-text-primary)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-3 py-1.5 text-sm',
  md: 'min-h-[44px] px-4 py-2 text-sm',
  lg: 'min-h-[48px] px-6 py-2.5 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--tv-radius-md)] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer select-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
