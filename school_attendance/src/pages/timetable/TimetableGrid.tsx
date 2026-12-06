import type { ReactNode } from 'react';
import { Coffee, TriangleAlert } from 'lucide-react';
import type { WeekDay } from '@/api/academics';
import type { TimeMaster } from '@/api/setup';
import { cn } from '@/utils/cn';
import { periodTime, type Slot } from './gridLayout';

type PeriodSlot = Extract<Slot, { kind: 'period' }>;

/**
 * Weekly grid: periods (rows) × weekdays (columns), break times as full-width rows.
 * Scrolls horizontally on small screens; the period column stays visible.
 */
export function TimetableGrid({
  days,
  slots,
  timeMasters,
  renderCell,
}: {
  days: WeekDay[];
  slots: Slot[];
  timeMasters: TimeMaster[];
  renderCell: (day: WeekDay, slot: PeriodSlot, time: { start: string; end: string }) => ReactNode;
}) {
  return (
    <div className="overflow-x-auto scrollbar-thin print:overflow-visible">
      <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-24 border-b border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              Period
            </th>
            {days.map((d) => (
              <th key={d} scope="col" className="border-b border-slate-200 px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <span className="hidden sm:inline">{d}</span>
                <span className="sm:hidden">{d.slice(0, 3)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) =>
            slot.kind === 'break' ? (
              <tr key={slot.key}>
                <th scope="row" className="sticky left-0 z-10 border-b border-slate-100 bg-amber-50/80 px-3 py-1.5 text-left text-[11px] font-medium text-amber-700">
                  {slot.start}–{slot.end}
                </th>
                <td colSpan={days.length} className="border-b border-slate-100 bg-[repeating-linear-gradient(135deg,var(--color-amber-50),var(--color-amber-50)_8px,var(--color-white)_8px,var(--color-white)_16px)] px-3 py-1.5">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                    <Coffee className="h-3.5 w-3.5" /> {slot.name}
                  </span>
                </td>
              </tr>
            ) : (
              <tr key={slot.key}>
                <th scope="row" className="sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-2 text-left align-top">
                  <span className="block text-sm font-semibold text-slate-900">P{slot.number}</span>
                  <span className="block text-[11px] text-slate-500">
                    {slot.start}
                    {slot.end && `–${slot.end}`}
                  </span>
                </th>
                {days.map((day) => (
                  <td key={day} className="border-b border-slate-100 p-1 align-top">
                    {renderCell(day, slot, periodTime(day, slot.number, timeMasters, { start: slot.start, end: slot.end }))}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

/** One lesson in a cell: subject in its colour, then teacher or class, and the time if it differs from the row. */
export function LessonCell({
  title,
  subtitle,
  color,
  time,
  showTime,
  conflict,
  onClick,
  empty,
  emptyLabel,
}: {
  title?: string;
  subtitle?: string;
  color?: string;
  time?: { start: string; end: string };
  showTime?: boolean;
  conflict?: string;
  onClick?: () => void;
  empty?: boolean;
  emptyLabel?: string;
}) {
  const body = empty ? (
    <span className="text-xs text-slate-300">{emptyLabel ?? '—'}</span>
  ) : (
    <>
      <span className="block truncate text-[13px] font-semibold leading-tight">{title}</span>
      {subtitle && <span className="mt-0.5 block truncate text-[11px] opacity-80">{subtitle}</span>}
      {showTime && time?.start && <span className="mt-0.5 block text-[10px] opacity-70">{time.start}–{time.end}</span>}
      {conflict && (
        <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-red-700" title={conflict}>
          <TriangleAlert className="h-3 w-3" /> Clash
        </span>
      )}
    </>
  );
  const classes = cn(
    'flex h-full min-h-14 w-full min-w-[7.5rem] flex-col justify-center rounded-lg px-2 py-1.5 text-left',
    empty ? 'border border-dashed border-slate-200' : cn('ring-1 ring-inset', color),
    conflict && 'ring-2 ring-red-400',
    onClick && 'transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
    onClick && empty && 'hover:border-primary-300 hover:bg-primary-50/40',
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={classes}>
      {body}
    </button>
  ) : (
    <div className={classes}>{body}</div>
  );
}
