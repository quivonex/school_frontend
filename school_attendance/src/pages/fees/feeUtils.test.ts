import { describe, expect, it } from 'vitest';
import type { ClassFeeRow, FeeRecord } from '@/api/fees';
import { headsTotal } from '@/api/fees';
import { classFeeSummary, escapeHtml, mergeSummaries, moneyError, paymentError, receiptHtml, sumAmounts } from './feeUtils';

const rec = (id: number, paid: string, pending: string, status: 'complete' | 'incomplete'): FeeRecord =>
  ({ id, student: id, fee_structure: 1, Year: 1, is_paid: status === 'complete', paid_on: null, paid_via: null, school: 1, paying_amount: paid, pending_fee: pending, transaction_id: null, status, remark: null, installments: [], created_at: '', updated_at: '' }) as FeeRecord;
const row = (id: number, records: FeeRecord[]): ClassFeeRow => ({ student: { id, first_name: 'A', last_name: 'B', roll_number: String(id), standard: '5', division: 'A', is_active: true }, fee_records: records });

describe('fee utils', () => {
  it('adds money without floating point drift', () => {
    expect(sumAmounts(['0.10', '0.20', null, ''])).toBe(0.3);
    expect(sumAmounts(['1000.55', 2000.45])).toBe(3001);
  });

  it('summarises a class from the backend amounts', () => {
    const s = classFeeSummary([row(1, [rec(1, '5000.00', '0.00', 'complete')]), row(2, [rec(2, '1000.00', '4000.00', 'incomplete')]), row(3, [])]);
    expect(s).toEqual({ students: 3, assigned: 2, notAssigned: 1, complete: 1, incomplete: 1, paid: 6000, pending: 4000 });
    expect(mergeSummaries([s, s]).pending).toBe(8000);
  });

  it('checks a payment against the pending fee', () => {
    expect(paymentError('', '100')).toMatch(/Enter/);
    expect(paymentError('abc', '100')).toMatch(/rupees/);
    expect(paymentError('0', '100')).toMatch(/more than 0/);
    expect(paymentError('100.01', '100.00')).toMatch(/Only 100.00/);
    expect(paymentError('100', '100.00')).toBeNull();
    expect(paymentError('10.5', '100')).toBeNull();
    expect(moneyError('12.345')).not.toBeNull();
    expect(moneyError('')).toBeNull();
  });

  it('totals the heads the backend counts (bus excluded)', () => {
    expect(headsTotal({ Tution: '1000', Exam_fee: '200', bus: '5000', books: null })).toBe(1200);
  });

  it('escapes receipt content', () => {
    expect(escapeHtml('<b>"x" & y</b>')).toBe('&lt;b&gt;&quot;x&quot; &amp; y&lt;/b&gt;');
    const html = receiptHtml({
      schoolName: 'Demo <School>',
      studentName: 'Asha',
      className: '5 - A',
      structure: 'Std 5',
      total: '5000',
      record: { id: 7, paying_amount: '1000', pending_fee: '4000', status: 'incomplete' },
      installment: null,
    });
    expect(html).toContain('Demo &lt;School&gt;');
    expect(html).toContain('Fee statement');
    expect(html).not.toContain('<School>');
  });
});
