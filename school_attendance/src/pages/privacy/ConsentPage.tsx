import { useState } from 'react';
import { History, ShieldCheck } from 'lucide-react';
import { Alert, Badge, Button, Card, CardHeader, ErrorState, FormField, Input, Modal, PageLoader, Select, Switch, useToast } from '@/components/ui';
import { DataTable, type Column } from '@/components/data';
import { privacyApi } from '@/api/privacy';
import type { ConsentGivenBy, ConsentHistoryRow, ConsentPurpose } from '@/api/types';
import { errorMessage } from '@/api/errors';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/auth/useAuth';
import { formatDateTime, humanize } from '@/utils/format';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const PURPOSE_HELP: Record<ConsentPurpose, string> = {
  data_processing: 'Needed to keep your school records (admission, attendance, marks, fees).',
  notifications: 'App notifications, SMS and e-mail from the school.',
  face_attendance: 'Using a face photo to mark attendance.',
  photo_publication: 'Showing photos in school publications and the app.',
};

interface Pending {
  purpose: ConsentPurpose;
  granted: boolean;
}

/** GET / POST auth/consent/. Students' consent must come from a parent or guardian (backend rule). */
export function ConsentPage() {
  useDocumentTitle('Privacy consents');
  const { user } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';
  const { data, loading, error, reload, setData } = useAsync(async () => (await privacyApi.consent()).data, []);
  const [pending, setPending] = useState<Pending | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [guardian, setGuardian] = useState<{ given_by: ConsentGivenBy; name: string; error: string | null }>({
    given_by: 'PARENT',
    name: '',
    error: null,
  });

  const save = async (purpose: ConsentPurpose, granted: boolean) => {
    setSavingKey(purpose);
    try {
      const result = await privacyApi.saveConsent(
        isStudent ? { purpose, granted, given_by: guardian.given_by, guardian_name: guardian.name.trim() } : { purpose, granted },
      );
      setData(result.data);
      toast.success(granted ? 'Consent given' : 'Consent withdrawn', data?.purposes[purpose]?.label);
      setPending(null);
    } catch (err) {
      toast.error('Could not save your choice', errorMessage(err));
    } finally {
      setSavingKey(null);
    }
  };

  const onToggle = (purpose: ConsentPurpose, granted: boolean) => {
    if (isStudent) {
      const last = data?.history.find((row) => row.given_by !== 'SELF');
      setGuardian({ given_by: last?.given_by ?? 'PARENT', name: last?.guardian_name ?? '', error: null });
      setPending({ purpose, granted });
    } else {
      void save(purpose, granted);
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const purposes = Object.entries(data.purposes) as Array<[ConsentPurpose, (typeof data.purposes)[ConsentPurpose]]>;
  const missing = purposes.filter(([, entry]) => entry.granted === null).length;

  const columns: Column<ConsentHistoryRow>[] = [
    { key: 'created_at', header: 'Date', render: (r) => formatDateTime(r.created_at), sortValue: (r) => r.created_at },
    { key: 'purpose', header: 'Purpose', render: (r) => data.purposes[r.purpose]?.label ?? humanize(r.purpose) },
    { key: 'granted', header: 'Choice', render: (r) => <Badge tone={r.granted ? 'success' : 'neutral'}>{r.granted ? 'Given' : 'Withdrawn'}</Badge> },
    { key: 'given_by', header: 'Given by', render: (r) => (r.given_by === 'SELF' ? 'Self' : `${humanize(r.given_by)}: ${r.guardian_name}`), hideOnMobile: true },
    { key: 'policy_version', header: 'Policy', render: (r) => `v${r.policy_version || '-'}`, hideOnMobile: true },
  ];

  return (
    <div className="space-y-5">
      {missing > 0 && (
        <Alert tone="warning" title={`${missing} choice${missing === 1 ? '' : 's'} not made yet`}>
          Please give or withdraw consent for each purpose below.
        </Alert>
      )}
      {isStudent && <Alert tone="info">For students, a parent or guardian gives consent. You'll be asked for their name.</Alert>}

      <Card>
        <CardHeader icon={<ShieldCheck className="h-5 w-5" />} title="Your consents" description={`Privacy policy version ${data.policy_version}`} />
        <ul className="divide-y divide-slate-100">
          {purposes.map(([purpose, entry]) => (
            <li key={purpose} className="flex items-start justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{entry.label}</p>
                <p className="mt-0.5 text-sm text-slate-500">{PURPOSE_HELP[purpose] ?? ''}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {entry.granted === null
                    ? 'No choice made yet'
                    : `${entry.granted ? 'Given' : 'Withdrawn'} ${formatDateTime(entry.updated_at)}${
                        entry.given_by && entry.given_by !== 'SELF' ? ` by ${entry.guardian_name} (${humanize(entry.given_by)})` : ''
                      }`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 pt-0.5">
                {entry.granted === null && <Badge tone="warning">Pending</Badge>}
                <Switch
                  label={entry.label}
                  checked={entry.granted === true}
                  disabled={savingKey === purpose}
                  onChange={(value) => onToggle(purpose, value)}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader icon={<History className="h-5 w-5" />} title="History" description="Every choice is kept, newest first." />
        <DataTable columns={columns} rows={data.history} rowKey={(r) => r.id} emptyTitle="No consent choices yet" />
      </Card>

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        busy={savingKey !== null}
        title={pending?.granted ? 'Parent / guardian consent' : 'Withdraw consent'}
        description={pending ? data.purposes[pending.purpose]?.label : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setPending(null)} disabled={savingKey !== null}>
              Cancel
            </Button>
            <Button
              loading={savingKey !== null}
              onClick={() => {
                if (!guardian.name.trim()) {
                  setGuardian((g) => ({ ...g, error: 'Name of the parent / guardian is required.' }));
                  return;
                }
                if (pending) void save(pending.purpose, pending.granted);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Given by" required>
            <Select
              value={guardian.given_by}
              onChange={(e) => setGuardian((g) => ({ ...g, given_by: e.target.value as ConsentGivenBy }))}
              options={[
                { value: 'PARENT', label: 'Parent' },
                { value: 'GUARDIAN', label: 'Guardian' },
              ]}
            />
          </FormField>
          <FormField label="Name of the parent / guardian" required error={guardian.error}>
            <Input value={guardian.name} onChange={(e) => setGuardian((g) => ({ ...g, name: e.target.value, error: null }))} data-autofocus />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
