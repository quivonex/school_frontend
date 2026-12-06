import { useState, type FormEvent } from 'react';
import { Hash, Mail, Phone, Search } from 'lucide-react';
import { admissionsApi, type Brochure } from '@/api/admissions';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, FormField, Input } from '@/components/ui';
import { PublicLayout } from '@/layout/PublicLayout';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { STATUS_TONE, fullName } from '@/pages/admissions/labels';
import { BrochurePaymentPanel } from './BrochurePaymentPanel';

type Mode = 'id' | 'phone' | 'email';

/**
 * Public status check: by application ID, by contact number (lists the IDs), or by e-mail with a
 * one-time code (lists the applications). Only status-related details are shown.
 */
export function EnquiryStatusPage() {
  useDocumentTitle('Application status');
  const [mode, setMode] = useState<Mode>('id');
  const [value, setValue] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [ids, setIds] = useState<string[]>([]);
  const [results, setResults] = useState<Brochure[]>([]);

  const reset = (m: Mode) => {
    setMode(m);
    setValue('');
    setOtp('');
    setOtpSent(false);
    setError(null);
    setInfo(null);
    setIds([]);
    setResults([]);
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const lookupId = (id: string) =>
    run(async () => {
      const res = await admissionsApi.statusById(id.trim());
      setResults([res.data]);
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return setError('Enter a value to search.');
    if (mode === 'id') return lookupId(value);
    if (mode === 'phone')
      return run(async () => {
        setResults([]);
        setIds((await admissionsApi.idsByContact(value.trim())).data ?? []);
      });
    if (!otpSent)
      return run(async () => {
        await admissionsApi.sendOtp(value.trim());
        setOtpSent(true);
        setInfo('A 6-digit code was sent to your e-mail. It is valid for 5 minutes.');
      });
    if (!/^\d{6}$/.test(otp.trim())) return setError('Enter the 6-digit code.');
    return run(async () => {
      const res = await admissionsApi.verifyOtp(value.trim(), otp.trim());
      const list = res.data.brochures ?? [];
      setResults(list);
      if (!list.length) setInfo(res.data.message || 'No applications found for this e-mail.');
    });
  };

  const modes: Array<{ key: Mode; label: string; icon: typeof Hash }> = [
    { key: 'id', label: 'Application ID', icon: Hash },
    { key: 'phone', label: 'Contact number', icon: Phone },
    { key: 'email', label: 'E-mail code', icon: Mail },
  ];

  return (
    <PublicLayout title="Application status" subtitle="Check the status of an admission enquiry.">
      <Card className="mb-5">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3" role="tablist">
          {modes.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              role="tab"
              aria-selected={mode === key}
              onClick={() => reset(key)}
              className={cn(
                'flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium',
                mode === key ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-800',
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
        <CardBody>
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FormField
              className="flex-1"
              label={mode === 'id' ? 'Application ID' : mode === 'phone' ? 'Contact number' : 'E-mail'}
              hint={mode === 'id' ? 'As shown after submitting, e.g. brochure000012.' : undefined}
            >
              <Input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                type={mode === 'email' ? 'email' : 'text'}
                inputMode={mode === 'phone' ? 'tel' : undefined}
                disabled={mode === 'email' && otpSent}
              />
            </FormField>
            {mode === 'email' && otpSent && (
              <FormField label="Code" className="sm:w-36">
                <Input value={otp} onChange={(e) => setOtp(e.target.value)} inputMode="numeric" maxLength={6} />
              </FormField>
            )}
            <Button type="submit" loading={busy} leftIcon={<Search className="h-4 w-4" />}>
              {mode === 'email' ? (otpSent ? 'Verify' : 'Send code') : 'Check'}
            </Button>
          </form>
          {mode === 'email' && otpSent && (
            <button type="button" className="mt-2 text-xs text-primary-600 hover:underline" onClick={() => reset('email')}>
              Use another e-mail
            </button>
          )}
        </CardBody>
      </Card>

      {error && (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      )}
      {info && (
        <Alert tone="info" className="mb-5">
          {info}
        </Alert>
      )}
      {ids.length > 0 && (
        <Card className="mb-5">
          <CardBody>
            <p className="mb-3 text-sm text-slate-600">Applications with this contact number:</p>
            <div className="flex flex-wrap gap-2">
              {ids.map((id) => (
                <Button key={id} size="sm" variant="outline" onClick={() => lookupId(id)}>
                  {id}
                </Button>
              ))}
            </div>
          </CardBody>
        </Card>
      )}
      <div className="space-y-5">
        {results.map((b) => (
          <StatusCard key={b.id} brochure={b} />
        ))}
      </div>
    </PublicLayout>
  );
}

function StatusCard({ brochure: b }: { brochure: Brochure }) {
  return (
    <div className="space-y-3">
      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">{fullName(b)}</p>
            <p className="text-sm text-slate-500">
              {b.brochure_id} · class {b.class_applying_for}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={STATUS_TONE[b.status]}>{b.status}</Badge>
            <Badge tone={b.is_paydone ? 'success' : 'neutral'}>{b.is_paydone ? 'Fee paid' : 'Fee not paid'}</Badge>
          </div>
        </CardBody>
        {b.status === 'Rejected' && b.rejection_reason && (
          <div className="border-t border-slate-100 px-5 py-3 text-sm text-red-700">Reason: {b.rejection_reason}</div>
        )}
      </Card>
      {!b.is_paydone && b.status !== 'Rejected' && <BrochurePaymentPanel schoolId={b.school_id} brochureId={b.brochure_id} standard={b.class_applying_for} />}
    </div>
  );
}
