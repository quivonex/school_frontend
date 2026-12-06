import type { AttendanceReportRow } from '@/api/attendance';
import { DayChip, PercentBadge } from './AttendanceBits';
import { reportDays } from './attendanceCodes';

/** Month grid: a row per person, a column per day, then present / absent / % totals. */
export function AttendanceGrid({ rows, nameOf, onRowClick }: { rows: AttendanceReportRow[]; nameOf: (r: AttendanceReportRow) => string; onRowClick?: (r: AttendanceReportRow) => void }) {
  const days = reportDays(rows);
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="min-w-full border-separate border-spacing-0 text-sm">
        <thead className="bg-slate-50 text-xs text-slate-500">
          <tr>
            <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left font-semibold">Name</th>
            {days.map((d) => (
              <th key={d} className="px-0.5 py-2 text-center font-medium">
                {d}
              </th>
            ))}
            <th className="px-2 py-2 text-right font-semibold">P</th>
            <th className="px-2 py-2 text-right font-semibold">A</th>
            <th className="px-3 py-2 text-right font-semibold">%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={(r.student_id ?? r.teacher_id ?? i) + '-' + i} className={onRowClick ? 'cursor-pointer hover:bg-slate-50' : undefined} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              <td className="sticky left-0 z-10 max-w-[12rem] truncate border-b border-slate-100 bg-white px-3 py-1.5 font-medium text-slate-900">{nameOf(r)}</td>
              {days.map((d) => (
                <td key={d} className="border-b border-slate-100 px-0.5 py-1.5 text-center">
                  <DayChip code={r.attendance_details[String(d)]} />
                </td>
              ))}
              <td className="border-b border-slate-100 px-2 py-1.5 text-right text-emerald-700">{r.present_days}</td>
              <td className="border-b border-slate-100 px-2 py-1.5 text-right text-red-700">{r.absent_days}</td>
              <td className="border-b border-slate-100 px-3 py-1.5 text-right">
                <PercentBadge row={r} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

