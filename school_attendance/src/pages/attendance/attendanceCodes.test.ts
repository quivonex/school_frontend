import { describe, expect, it } from 'vitest';
import { clock12, parseCode, percentage, recordStatus, reportCsv, reportDays } from './attendanceCodes';
import { reportTotals as totals } from './attendanceCodes';

const row = (details: Record<string, string>, present: number, absent: number) => ({
  student_name: 'Asha', attendance_details: details, total_days: 0, present_days: present, absent_days: absent, paid_holidays: 0, current_days: present + absent,
});

describe('attendance codes', () => {
  it('reads the backend day codes', () => {
    expect(parseCode('In: 2026-11-02 08:01:10, Out: 2026-11-02 13:05:00')).toMatchObject({ kind: 'present', short: 'P', inTime: '2026-11-02 08:01:10' });
    expect(parseCode('A').kind).toBe('absent');
    expect(parseCode('WO').kind).toBe('weekly_off');
    expect(parseCode('PH')).toMatchObject({ kind: 'holiday', short: 'H' });
    expect(parseCode('SL')).toMatchObject({ kind: 'leave', label: 'Sick leave' });
    expect(parseCode('').kind).toBe('unknown');
  });
  it('computes the percentage over working days only', () => {
    expect(percentage(row({}, 18, 2))).toBe(90);
    expect(percentage(row({}, 0, 0))).toBeNull();
    expect(percentage(row({}, 1, 2))).toBe(33.3);
  });
  it('lists the days of a report and builds a CSV', () => {
    const rows = [row({ '3': 'A', '1': 'In: a, Out: b', '2': 'WO' }, 1, 1)];
    expect(reportDays(rows)).toEqual([1, 2, 3]);
    const csv = reportCsv(rows, (r) => String(r.student_name));
    expect(csv.split('\n')[0]).toBe('Name,1,2,3,Present,Absent,Working days,Attendance %');
    expect(csv.split('\n')[1]).toBe('Asha,P,WO,A,1,1,2,50');
  });
  it('gives the status of a raw record like the backend reports', () => {
    expect(recordStatus({ in_time: 'x', out_time: 'y' })).toBe('present');
    expect(recordStatus({ in_time: 'x', out_time: null })).toBe('in_only');
    expect(recordStatus(null)).toBe('absent');
  });
  it('formats the check-out time as hh:mm:ss AM/PM', () => {
    expect(clock12(new Date(2026, 10, 29, 0, 5, 9))).toBe('12:05:09 AM');
    expect(clock12(new Date(2026, 10, 29, 13, 0, 0))).toBe('01:00:00 PM');
  });

  it('totals a complete report', () => {
    const r = (p: number, a: number) => ({ attendance_details: {}, total_days: 30, present_days: p, absent_days: a, paid_holidays: 0, current_days: 30 });
    expect(totals([r(18, 2), r(15, 5)])).toEqual({ people: 2, present: 33, absent: 7, percent: 82.5 });
    expect(totals([]).percent).toBeNull();
  });
});
