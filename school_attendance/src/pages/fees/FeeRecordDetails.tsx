import { Pencil, Printer } from 'lucide-react';
import { amount, type FeeInstallment, type FeeRecord } from '@/api/fees';
import { Button, IconButton } from '@/components/ui';
import { formatCurrency, formatDate } from '@/utils/format';
import { FeeStatusBadge } from './FeeBits';
import { printHtml, receiptHtml, type ReceiptInput } from './feeUtils';

/**
 * One fee record: amounts from the backend and its payments, with printable receipts.
 * `receipt` fills in the names shown on the printout.
 */
export function FeeRecordDetails({
  record,
  title,
  total,
  receipt,
  onEditPayment,
  canEdit = (p) => !!p.transaction_id,
}: {
  record: FeeRecord;
  title: string;
  total: string | null;
  receipt: Omit<ReceiptInput, 'record' | 'installment' | 'total' | 'structure'>;
  onEditPayment?: (installment: FeeInstallment) => void;
  /** Whether a payment can be corrected (it needs a transaction id the backend can find). */
  canEdit?: (installment: FeeInstallment) => boolean;
}) {
  const payments = record.installments.slice().sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.id - a.id);
  const print = (installment: FeeInstallment | null) => printHtml(receiptHtml({ ...receipt, structure: title, total, record, installment }));
  return (
    <div className="rounded-xl border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="text-xs text-slate-500">Record #{record.id}</p>
        </div>
        <div className="flex items-center gap-2">
          <FeeStatusBadge status={record.status} />
          <Button size="sm" variant="outline" leftIcon={<Printer className="h-4 w-4" />} onClick={() => print(null)}>
            Statement
          </Button>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3 px-4 py-3 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Total fee</dt>
          <dd className="font-semibold text-slate-900">{formatCurrency(total)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Paid</dt>
          <dd className="font-semibold text-emerald-700">{formatCurrency(amount(record.paying_amount))}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Pending</dt>
          <dd className="font-semibold text-amber-700">{formatCurrency(record.pending_fee)}</dd>
        </div>
      </dl>
      {payments.length === 0 ? (
        <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-500">No payments yet.</p>
      ) : (
        <div className="overflow-x-auto border-t border-slate-100">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2">Paid on</th>
                <th className="px-4 py-2 text-right">Amount</th>
                <th className="px-4 py-2">Method</th>
                <th className="px-4 py-2">Transaction id</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 whitespace-nowrap">{formatDate(p.paid_on)}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.amount_paid)}</td>
                  <td className="px-4 py-2 capitalize">{p.paid_via}</td>
                  <td className="px-4 py-2 text-slate-500">{p.transaction_id || '-'}</td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-1">
                      <IconButton label="Print receipt" icon={<Printer className="h-4 w-4" />} onClick={() => print(p)} />
                      {onEditPayment && canEdit(p) && <IconButton label="Edit payment" icon={<Pencil className="h-4 w-4" />} onClick={() => onEditPayment(p)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
