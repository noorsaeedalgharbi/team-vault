import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

type AlertVariant = 'success' | 'error' | 'warning' | 'info';

interface AlertProps {
  variant: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const styles: Record<AlertVariant, string> = {
  success:
    'bg-[var(--tv-success-bg)] text-[var(--tv-success-text)] border-[var(--tv-success-border)]',
  error:
    'bg-[var(--tv-danger-bg)] text-[var(--tv-danger-text)] border-[var(--tv-danger-border)]',
  warning:
    'bg-[var(--tv-warning-bg)] text-[var(--tv-warning-text)] border-[var(--tv-warning-border)]',
  info: 'bg-[var(--tv-bg-subtle)] text-[var(--tv-brand-soft-text)] border-[var(--tv-border-brand)]',
};

export function Alert({ variant, title, children, className = '' }: AlertProps) {
  const Icon =
    variant === 'success' ? CheckCircle2 : variant === 'info' ? Info : AlertCircle;
  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={`flex items-start gap-3 rounded-[var(--tv-radius-md)] border p-3.5 text-sm ${styles[variant]} ${className}`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-bold leading-snug">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
