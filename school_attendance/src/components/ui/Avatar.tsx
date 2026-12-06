import { cn } from '@/utils/cn';
import { initials } from '@/utils/format';

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-14 w-14 text-lg' };

export function Avatar({ name, size = 'md', className }: { name: string | null | undefined; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-violet-500 font-semibold text-white',
        SIZES[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
