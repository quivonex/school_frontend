import { LoaderCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

const SIZES = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-8 w-8' };

export function Spinner({ size = 'md', className, label }: { size?: keyof typeof SIZES; className?: string; label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <LoaderCircle aria-hidden className={cn('animate-spin text-primary-600', SIZES[size], className)} />
      <span className={label ? 'text-sm text-slate-500' : 'sr-only'}>{label ?? 'Loading'}</span>
    </span>
  );
}

/** Full-area loader for pages and panels. */
export function PageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner size="lg" label={label} />
    </div>
  );
}
