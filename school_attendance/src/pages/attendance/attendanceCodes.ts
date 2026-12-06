/**
 * Reading the attendance reports of the backend. Each day of a month report holds a code:
 *   "In: <time>, Out: <time>"  present (both times recorded)
 *   "A"                         absent (no record, or only an in-time)
 *   "WO"                        weekly off (Sunday)
 *   "PH"                        paid holiday (holiday calendar)
 *   "SL" / "CL" / "PL"          teacher on sick / casual / paid leave
 */
import type { AttendanceReportRow } from '@/api/attendance';

export type DayKind = 'present' | 'absent' | 'weekly_off' | 'holiday' | 'leave' | 'unknown';

export interface DayCode {
  kind: DayKind;
  short: string;
  label: string;
  inTime?: string;
  outTime?: string;
}

const LEAVES: Record<string, string> = { SL: 'Sick leave', CL: 'Casual leave', PL: 'Paid leave', Sick: 'Sick leave', Casual: 'Casual leave', Paid: 'Paid leave' };

export function parseCode(code: string | undefined | null): DayCode {
  const c = (code ?? '').trim();
  if (!c) return { kind: 'unknown', short: '', label: 'No data' };
  const m = /^In:\s*(.*?),\s*Out:\s*(.*)$/i.exec(c);
  if (m) return { kind: 'present', short: 'P', label: 'Present', inTime: m[1].trim(), outTime: m[2].trim() };
  if (c === 'A') return { kind: 'absent', short: 'A', label: 'Absent' };
  if (c === 'WO') return { kind: 'weekly_off', short: 'WO', label: 'Weekly off' };
  if (c === 'PH') return { kind: 'holiday', short: 'H', label: 'Holiday' };
  if (LEAVES[c]) return { kind: 'leave', short: c.length === 2 ? c : c.slice(0, 1) + 'L', label: LEAVES[c] };
  return { kind: 'unknown', short: c.slice(0, 3), label: c };
}

export const KIND_CLASS: Record<DayKind, string> = {
  present: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  absent: 'bg-red-50 text-red-700 ring-red-200',
  weekly_off: 'bg-slate-100 text-slate-500 ring-slate-200',
  holiday: 'bg-amber-50 text-amber-700 ring-amber-200',
  leave: 'bg-violet-50 text-violet-700 ring-violet-200',
  unknown: 'bg-white text-slate-400 ring-slate-200',
};

/**
 * Attendance % of a report row: present days out of working days (present + absent), the same
 * days the backend counts in current_days. Null when there were no working days.
 */
export function percentage(row: Pick<AttendanceReportRow, 'present_days' | 'absent_days'>): number | null {
  const working = row.present_days + row.absent_days;
  return working > 0 ? Math.round((row.present_days / working) * 1000) / 10 : null;
}

/** Day numbers present in a report, sorted (a date range may start mid-month). */
export function reportDays(rows: AttendanceReportRow[]): number[] {
  const set = new Set<number>();
  for (const r of rows) for (const k of Object.keys(r.attendance_details ?? {})) set.add(Number(k));
  return Array.from(set).filter((n) => n > 0).sort((a, b) => a - b);
}

/** Status of one raw record (student or teacher) on its day, by the backend's rule. */
export function recordStatus(r: { in_time: string | null; out_time: string | null } | null | undefined): 'present' | 'in_only' | 'absent' {
  if (!r || !r.in_time) return 'absent';
  return r.out_time ? 'present' : 'in_only';
}

/** CSV of a loaded month report (all rows of the class / school, as returned by the backend). */
export function reportCsv(rows: AttendanceReportRow[], nameOf: (r: AttendanceReportRow) => string): string {
  const days = reportDays(rows);
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['Name', ...days.map(String), 'Present', 'Absent', 'Working days', 'Attendance %'];
  const lines = rows.map((r) => [
    nameOf(r),
    ...days.map((d) => parseCode(r.attendance_details[String(d)]).short),
    r.present_days,
    r.absent_days,
    r.present_days + r.absent_days,
    percentage(r) ?? '',
  ]);
  return [head, ...lines].map((l) => l.map(esc).join(',')).join('\n');
}

/** Today as YYYY-MM-DD in the browser's time zone. */
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const thisMonth = () => todayIso().slice(0, 7);

/** "hh:mm:ss AM" in the browser's time (the check-out view stores the time it is sent). */
export function clock12(d = new Date()): string {
  const h = d.getHours();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h % 12 === 0 ? 12 : h % 12)}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Saves text as a file in the browser. */
export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob(['﻿', text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Totals over a complete report (every row returned for the class / school and period). */
export function reportTotals(rows: AttendanceReportRow[]) {
  const present = rows.reduce((s, r) => s + r.present_days, 0);
  const absent = rows.reduce((s, r) => s + r.absent_days, 0);
  return { people: rows.length, present, absent, percent: present + absent > 0 ? Math.round((present / (present + absent)) * 1000) / 10 : null };
}
