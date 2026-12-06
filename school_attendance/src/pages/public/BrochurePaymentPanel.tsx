import { useEffect, useState } from 'react';
import { CircleCheck, QrCode } from 'lucide-react';
import { admissionsApi } from '@/api/admissions';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardHeader, FormField, Input } from '@/components/ui';
import { formatCurrency } from '@/utils/format';
import { useAsync } from '@/hooks/useAsync';

/**
 * Public brochure-fee payment, as the backend supports it: the parent pays the school's UPI QR
 * (school_qr with the brochure fee of the class), then submits the transaction ID. The payment is
 * saved as Pending; the school marks it Completed after checking. No payment gateway exists.
 */
export function BrochurePaymentPanel({ schoolId, brochureId, standard }: { schoolId: number; brochureId: string; standard: string }) {
  const existing = useAsync(async () => {
    const res = await admissionsApi.paymentForBrochure(schoolId, brochureId);
    return res.ok ? res.data : null;
  }, [schoolId, brochureId]);
  const fee = useAsync(async () => {
    const res = await admissionsApi.feeForStandard(standard);
    // The lookup is by standard only; ignore a fee that belongs to another school.
    return res.ok && res.data && Number(res.data.school) === schoolId ? res.data : null;
  }, [standard, schoolId]);
  const [qr, setQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [txn, setTxn] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (fee.data?.fee) setAmount(String(fee.data.fee));
  }, [fee.data?.fee]);

  useEffect(() => {
    if (fee.loading || existing.data) return;
    let url: string | null = null;
    admissionsApi
      .schoolUpiQr(schoolId, fee.data?.fee ? String(fee.data.fee) : undefined)
      .then((u) => {
        url = u;
        setQr(u);
      })
      .catch((err) => setQrError(errorMessage(err)));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [schoolId, fee.loading, fee.data?.fee, existing.data]);

  if (existing.loading) return null;
  if (existing.data || done) {
    const status = existing.data?.payment_status ?? 'Pending';
    return (
      <Alert tone={status === 'Completed' ? 'success' : status === 'Failed' ? 'danger' : 'info'}>
        Brochure fee payment: <strong>{status}</strong>
        {status === 'Pending' && '. The school will confirm it after checking.'}
        {status === 'Failed' && '. Please contact the school office.'}
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader icon={<QrCode className="h-5 w-5" />} title="Pay the brochure fee" description={fee.data ? `Fee for class ${standard}: ${formatCurrency(fee.data.fee)}` : 'Ask the school office for the fee amount.'} />
      <CardBody className="grid gap-5 md:grid-cols-[12rem_1fr]">
        <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-3">
          {qr ? <img src={qr} alt="School UPI QR code" className="h-44 w-44" /> : <p className="py-8 text-center text-xs text-slate-500">{qrError ?? 'Loading QR code...'}</p>}
          <p className="mt-2 text-center text-xs text-slate-500">Scan with any UPI app</p>
        </div>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!txn.trim() || !amount.trim()) return setError('Enter the amount and the UPI transaction ID.');
            if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) return setError('Enter a valid amount.');
            setBusy(true);
            setError(null);
            try {
              await admissionsApi.createPayment(
                {
                  school_id: schoolId,
                  broucher: brochureId,
                  ...(fee.data?.fee ? { fee_amount: fee.data.fee } : {}),
                  payment_amount: amount.trim(),
                  payment_date: new Date().toISOString().slice(0, 10),
                  payment_method: 'UPI',
                  transaction_id: txn.trim(),
                  payment_status: 'Pending',
                },
                { public: true },
              );
              setDone(true);
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          {error && <Alert tone="danger">{error}</Alert>}
          <FormField label="Amount paid (₹)" required>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
          </FormField>
          <FormField label="UPI transaction ID" required hint="Shown in your UPI app after paying (UTR / reference no.).">
            <Input value={txn} onChange={(e) => setTxn(e.target.value)} maxLength={100} />
          </FormField>
          <Button type="submit" loading={busy} leftIcon={<CircleCheck className="h-4 w-4" />}>
            Submit payment details
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
