import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/cn';

type Tone = 'indigo' | 'emerald' | 'amber' | 'sky' | 'rose' | 'violet';

const TONES: Record<Tone, { bg: string; icon: string }> = {
  indigo: { bg: 'from-indigo-50 to-white', icon: 'bg-indigo-600 text-white' },
  emerald: { bg: 'from-emerald-50 to-white', icon: 'bg-emerald-600 text-white' },
  amber: { bg: 'from-amber-50 to-white', icon: 'bg-amber-500 text-white' },
  sky: { bg: 'from-sky-50 to-white', icon: 'bg-sky-600 text-white' },
  rose: { bg: 'from-rose-50 to-white', icon: 'bg-rose-600 text-white' },
  violet: { bg: 'from-violet-50 to-white', icon: 'bg-violet-600 text-white' },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: Tone;
  hint?: ReactNode;
  to?: string;
}

/** Dashboard tile: label, value, icon, subtle gradient. Clickable when `to` is set. */
export function StatCard({ label, value, icon, tone = 'indigo', hint, to }: StatCardProps) {
  const body = (
    <div
      className={cn(
        'group relative h-full rounded-xl border border-slate-200 bg-gradient-to-br p-4 shadow-card',
        TONES[tone].bg,
        to && 'transition-colors hover:border-primary-200',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1.5 truncate text-xl font-semibold text-slate-900">{value}</p>
        </div>
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', TONES[tone].icon)}>
          {icon}
        </span>
      </div>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
      {to && (
        <ArrowUpRight className="absolute bottom-3 right-3 h-4 w-4 text-slate-300 group-hover:text-primary-500" />
      )}
    </div>
  );
  return to ? (
    <Link to={to} className="block h-full focus-visible:rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}
