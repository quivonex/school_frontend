import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errors';
import { Alert, Button, FormField, Modal, Textarea } from '@/components/ui';

/**
 * Approve / reject one or more enquiries. A reason is required to reject
 * (AdminApprovalSerializer); approving sends an empty reason.
 */
export function DecisionDialog({
  open,
  action,
  count,
  onClose,
  onConfirm,
}: {
  open: boolean;
  action: 'approve' | 'reject';
  count: number;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);
  const reject = action === 'reject';
  const label = `${reject ? 'Reject' : 'Approve'} ${count === 1 ? 'application' : `${count} applications`}`;
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      title={label}
      description={reject ? 'The reason is shown to the parent on the status page.' : 'The parent sees the new status on the status page.'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={reject ? 'danger' : 'success'}
            loading={busy}
            disabled={reject && !reason.trim()}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await onConfirm(reason.trim());
              } catch (err) {
                setError(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            {reject ? 'Reject' : 'Approve'}
          </Button>
        </>
      }
    >
      {error && (
        <Alert tone="danger" className="mb-3">
          {error}
        </Alert>
      )}
      {reject ? (
        <FormField label="Reason for rejection" required>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} data-autofocus />
        </FormField>
      ) : (
        <p className="text-sm text-slate-600">Approve and notify through the status page?</p>
      )}
    </Modal>
  );
}
