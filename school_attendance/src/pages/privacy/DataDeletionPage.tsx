import { useState } from 'react';
import { CircleCheck, Clock, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardFooter, CardHeader, ConfirmDialog, ErrorState, FormField, PageLoader, Textarea, useToast } from '@/components/ui';
import { privacyApi } from '@/api/privacy';
import type { DataRow, ErasureRequest } from '@/api/types';
import { errorMessage } from '@/api/errors';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/auth/useAuth';
import { formatDateTime } from '@/utils/format';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const STATUS_TONE = { PENDING: 'warning', REJECTED: 'danger', COMPLETED: 'success' } as const;

/** POST auth/data-deletion/ {reason}. The school admin approves or rejects the request. */
export function DataDeletionPage() {
  useDocumentTitle('Delete my data');
  const { user } = useAuth();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState(false);
  const isSuperAdmin = user?.role === 'SUPERADMIN';

  // The latest request is part of "my data" (accounts.DataErasureRequest rows).
  const { data: latest, loading, error, reload, setData } = useAsync(async () => {
    if (isSuperAdmin) return null;
    const records = (await privacyApi.myData()).data.records;
    const rows = (records['accounts.DataErasureRequest'] ?? []) as DataRow[];
    const sorted = [...rows].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return (sorted[0] ?? null) as unknown as ErasureRequest | null;
  }, [isSuperAdmin]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const pending = latest?.status === 'PENDING';

  return (
    <div className="max-w-3xl space-y-5">
      {latest && (
        <Alert
          tone={latest.status === 'PENDING' ? 'info' : latest.status === 'COMPLETED' ? 'success' : 'warning'}
          title={
            <span className="flex flex-wrap items-center gap-2">
              Your last request <Badge tone={STATUS_TONE[latest.status]}>{latest.status.toLowerCase()}</Badge>
            </span>
          }
        >
          Sent {formatDateTime(latest.created_at)}
          {latest.processed_at ? `, processed ${formatDateTime(latest.processed_at)}` : ''}
          {latest.note ? `. Note from the school: ${latest.note}` : ''}
        </Alert>
      )}

      <Card>
        <CardHeader icon={<Trash2 className="h-5 w-5" />} title="Ask the school to erase your personal data" />
        <CardBody className="space-y-4 text-sm text-slate-600">
          <ul className="space-y-2">
            <li className="flex gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              Your school admin reviews the request and approves or rejects it.
            </li>
            <li className="flex gap-2">
              <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              When approved, your name, contact details, ID numbers, photos and documents are erased and your login is
              turned off. Marks, attendance and fee records stay, without your personal details, because the school must
              keep them.
            </li>
          </ul>
          {isSuperAdmin ? (
            <Alert tone="info">A super admin account cannot be erased through the app.</Alert>
          ) : (
            <FormField label="Reason (optional)" hint="Helps the school process your request.">
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={2000} disabled={pending} />
            </FormField>
          )}
        </CardBody>
        {!isSuperAdmin && (
          <CardFooter>
            <Button variant="danger" disabled={pending} onClick={() => setConfirm(true)} leftIcon={<Trash2 className="h-4 w-4" />}>
              {pending ? 'Request pending' : 'Send deletion request'}
            </Button>
          </CardFooter>
        )}
      </Card>

      <ConfirmDialog
        open={confirm}
        title="Send the deletion request?"
        message="If the school approves it, your personal data is erased and you can no longer sign in. This cannot be undone."
        confirmLabel="Send request"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          try {
            const result = await privacyApi.requestDeletion(reason.trim());
            setData(result.data);
            setReason('');
            toast.success(result.status === 201 ? 'Request sent' : 'Request already pending', result.message);
          } catch (err) {
            toast.error('Could not send the request', errorMessage(err));
          } finally {
            setConfirm(false);
          }
        }}
      />
    </div>
  );
}
