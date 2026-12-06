import { describe, expect, it } from 'vitest';
import { daysOverdue, issueState } from './library';
import { hhmmOf, timesOverlap } from './transport';
import { HELP_NUMBER_RE, nowHHMM } from './office';

describe('library issue state', () => {
  const today = '2026-11-29';
  it('is returned, overdue or issued', () => {
    expect(issueState({ return_date: '2026-11-20', due_date: '2026-11-10' }, today)).toBe('returned');
    expect(issueState({ return_date: null, due_date: '2026-11-28' }, today)).toBe('overdue');
    expect(issueState({ return_date: null, due_date: today }, today)).toBe('issued');
    expect(issueState({ return_date: null, due_date: null }, today)).toBe('issued');
  });
  it('counts overdue days without computing a fine', () => {
    expect(daysOverdue({ return_date: null, due_date: '2026-11-19' }, today)).toBe(10);
    expect(daysOverdue({ return_date: '2026-11-25', due_date: '2026-11-19' }, today)).toBe(0);
  });
});

describe('transport and office helpers', () => {
  it('detects overlapping route times like route_create', () => {
    expect(timesOverlap('07:00', '09:00', '08:30', '10:00')).toBe(true);
    expect(timesOverlap('07:00', '09:00', '09:00', '10:00')).toBe(false);
    expect(timesOverlap('', '09:00', '08:00', '10:00')).toBe(false);
    expect(hhmmOf('07:30:00')).toBe('07:30');
  });
  it('checks help numbers and formats times', () => {
    expect(HELP_NUMBER_RE.test('+91 9876543210')).toBe(true);
    expect(HELP_NUMBER_RE.test('9876543210')).toBe(false);
    expect(nowHHMM(new Date(2026, 0, 1, 9, 5))).toBe('09:05');
  });
});
