/**
 * Fee helpers. Paid and pending amounts always come from the backend fee record
 * (paying_amount, pending_fee); these helpers only add up rows that were loaded in full.
 */
import { amount, type ClassFeeRow, type FeeInstallment, type FeeRecord, type FeeStructure } from '@/api/fees';

/** Adds money values in paise to avoid floating point drift; returns rupees. */
export function sumAmounts(values: Array<string | number | null | undefined>): number {
  return values.reduce<number>((sum, v) => sum + Math.round(amount(v) * 100), 0) / 100;
}

export interface FeeSummary {
  students: number;
  /** Students with at least one fee record. */
  assigned: number;
  notAssigned: number;
  complete: number;
  incomplete: number;
  paid: number;
  pending: number;
}

/** Summary of a class from fee-history (every student of the class, every record of the year). */
export function classFeeSummary(rows: ClassFeeRow[]): FeeSummary {
  const records = rows.flatMap((r) => r.fee_records);
  const assigned = rows.filter((r) => r.fee_records.length > 0).length;
  return {
    students: rows.length,
    assigned,
    notAssigned: rows.length - assigned,
    complete: records.filter((r) => r.status === 'complete').length,
    incomplete: records.filter((r) => r.status !== 'complete').length,
    paid: sumAmounts(records.map((r) => r.paying_amount)),
    pending: sumAmounts(records.map((r) => r.pending_fee)),
  };
}

export function mergeSummaries(list: FeeSummary[]): FeeSummary {
  const add = (k: keyof FeeSummary) => list.reduce((s, x) => s + x[k], 0);
  return {
    students: add('students'),
    assigned: add('assigned'),
    notAssigned: add('notAssigned'),
    complete: add('complete'),
    incomplete: add('incomplete'),
    paid: sumAmounts(list.map((x) => x.paid)),
    pending: sumAmounts(list.map((x) => x.pending)),
  };
}

/**
 * Checks a payment amount against the pending fee from the backend. The backend itself does not
 * refuse an overpayment, so the form does.
 */
export function paymentError(value: string, pending: string | number | null | undefined): string | null {
  const text = value.trim();
  if (!text) return 'Enter the amount.';
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'Enter an amount in rupees, with up to 2 decimals.';
  const n = Number(text);
  if (n <= 0) return 'The amount must be more than 0.';
  const left = amount(pending);
  if (n > left) return `Only ${left.toFixed(2)} is pending.`;
  return null;
}

/** Whole rupees or rupees with paise, for structure fields. */
export function moneyError(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  return /^\d+(\.\d{1,2})?$/.test(text) ? null : 'Enter an amount in rupees, with up to 2 decimals.';
}

/** "Std 5 · 2026-27" label of a structure. */
export function structureLabel(s: Pick<FeeStructure, 'standard'> | null | undefined, yearName: string): string {
  if (!s) return 'Fee structure';
  return `Std ${s.standard ?? '-'}${yearName ? ` · ${yearName}` : ''}`;
}

export function escapeHtml(text: unknown): string {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

const rupees = (v: string | number | null | undefined) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount(v));

export interface ReceiptInput {
  schoolName: string;
  studentName: string;
  className: string;
  rollNumber?: string | null;
  structure: string;
  total: string | number | null;
  record: Pick<FeeRecord, 'id' | 'paying_amount' | 'pending_fee' | 'status'>;
  installment: FeeInstallment | null;
}

/**
 * A printable receipt built from the stored records only (the backend PDF is not available).
 * With an installment it is a payment receipt; without one a fee statement.
 */
export function receiptHtml(r: ReceiptInput): string {
  const i = r.installment;
  const rows: Array<[string, string]> = [
    ['Student', r.studentName],
    ['Class', `${r.className}${r.rollNumber ? ` · Roll ${r.rollNumber}` : ''}`],
    ['Fee', r.structure],
    ...(i
      ? ([
          ['Amount paid', rupees(i.amount_paid)],
          ['Paid on', i.paid_on],
          ['Payment method', i.paid_via === 'online' ? 'Online' : 'Offline'],
          ['Transaction id', i.transaction_id ?? '-'],
          ...(i.remark ? ([['Remark', i.remark]] as Array<[string, string]>) : []),
        ] as Array<[string, string]>)
      : []),
    ['Total fee', rupees(r.total)],
    ['Total paid to date', rupees(r.record.paying_amount)],
    ['Pending', rupees(r.record.pending_fee)],
    ['Status', r.record.status === 'complete' ? 'Fully paid' : 'Not fully paid'],
  ];
  const title = i ? 'Fee receipt' : 'Fee statement';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font-family:system-ui,sans-serif;color:#0f172a;margin:32px}h1{font-size:20px;margin:0}h2{font-size:14px;color:#475569;font-weight:500;margin:4px 0 24px}
table{width:100%;border-collapse:collapse;font-size:14px}td{padding:8px 4px;border-bottom:1px solid #e2e8f0}td:first-child{color:#64748b;width:40%}
.foot{margin-top:24px;font-size:12px;color:#64748b}</style></head><body>
<h1>${escapeHtml(r.schoolName)}</h1><h2>${escapeHtml(title)} · Record #${escapeHtml(r.record.id)}${i ? ` · Payment #${escapeHtml(i.id)}` : ''}</h2>
<table>${rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}</table>
<p class="foot">Printed on ${escapeHtml(new Date().toLocaleString('en-IN'))} from the school records.</p></body></html>`;
}

/** Prints HTML through a hidden iframe (no pop-up window needed). */
export function printHtml(html: string): void {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc || !frame.contentWindow) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  frame.contentWindow.focus();
  frame.contentWindow.print();
  window.setTimeout(() => frame.remove(), 1000);
}
