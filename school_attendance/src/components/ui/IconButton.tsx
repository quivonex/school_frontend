import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** Small square action button for table rows; `label` is the accessible name and tooltip. */
export function IconButton({
  label,
  icon,
  onClick,
  tone = 'neutral',
  disabled,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  tone?: 'neutral' | 'primary' | 'danger';
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        tone === 'danger' && 'text-slate-400 hover:bg-red-50 hover:text-red-600',
        tone === 'primary' && 'text-slate-400 hover:bg-primary-50 hover:text-primary-600',
        tone === 'neutral' && 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
      )}
    >
      {icon}
    </button>
  );
}
