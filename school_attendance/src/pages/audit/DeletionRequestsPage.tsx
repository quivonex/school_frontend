import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { privacyApi } from '@/api/privacy';
import type { ErasureRequest } from '@/api/types';
import { Alert, Badge, Button, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, TableCard, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { useAuth } from '@/auth/useAuth';
import { ROLE_LABELS } from '@/config/roles';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { AuditTabs } from './AuditBits';

type StatusFilter = '' | 'pending' | 'rejected' | 'completed';

/**
 * Data deletion (erasure) requests. Approving erases the person's personal data and disables
 * their login; marks, attendance and fee records stay (school records). Backend rules: nobody
 * processes their own request, and only the super admin may erase a school admin.
 */
export function DeletionRequestsPage() {
  useDocumentTitle('Data deletion requests');
  const toast = useToast();
  const { user } = useAuth();
  const { schools } = useSchool();
  const isSuper = user?.role === 'SUPERADMIN';
  const [status, setStatus] = useState<StatusFilter>('pending');
  const query = useAsync(() => privacyApi.deletionRequests(status || undefined), [status]);
  const [deciding, setDeciding] = useState<{ row: ErasureRequest; action: 'approve' | 'reject' } | null>(null);

  const blocked = (r: ErasureRequest): string | null => {
    if (r.user === user?.id) return 'Your own request';
    if (!isSuper && r.role === 'ADMIN') return 'Super admin only';
    return null;
  };

  const columns: Column<ErasureRequest>[] = [
    {
      key: 'user',
      header: 'Person',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.username}</p>
          <p className="text-xs text-slate-500">{ROLE_LABELS[r.role] ?? r.role}</p>
        </div>
      ),
    },
    ...(isSuper
      ? [{ key: 'school', header: 'School', hideOnMobile: true, render: (r: ErasureRequest) => schools.find((s) => s.id === r.school)?.school_name ?? (r.school ? `School #${r.school}` : '-') } as Column<ErasureRequest>]
      : []),
    { key: 'reason', header: 'Reason', render: (r) => <span className="line-clamp-2 text-slate-600">{r.reason || '-'}</span> },
    { key: 'created_at', header: 'Requested', render: (r) => formatDateTime(r.created_at) },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div>
          <Badge tone={r.status === 'COMPLETED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>{r.status === 'COMPLETED' ? 'Erased' : r.status === 'REJECTED' ? 'Rejected' : 'Pending'}</Badge>
          {r.processed_at && <p className="mt-1 text-xs text-slate-500">{formatDateTime(r.processed_at)}</p>}
          {r.note && <p className="text-xs text-slate-500">{r.note}</p>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Data deletion requests" description="Requests from students, staff and other users to erase their personal data." />
      <AuditTabs />
      <Alert tone="warning" className="mb-4">
        Approving erases the person's personal data and disables their login. It cannot be undone. Marks, attendance and fee records are kept as school records.
      </Alert>
      <TableCard
        toolbar={
          <Select
            className="sm:w-44"
            aria-label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            placeholder="All requests"
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'completed', label: 'Erased' },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={query.data ?? []}
          rowKey={(r) => r.id}
          loading={query.loading}
          error={query.error}
          onRetry={query.reload}
          emptyTitle={status === 'pending' ? 'No pending requests' : 'No requests'}
          actions={(r) => {
            if (r.status !== 'PENDING') return null;
            const why = blocked(r);
            if (why) return <span className="text-xs text-slate-400">{why}</span>;
            return (
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" leftIcon={<Check className="h-4 w-4" />} onClick={() => setDeciding({ row: r, action: 'approve' })}>
                  Erase
                </Button>
                <Button size="sm" variant="outline" leftIcon={<X className="h-4 w-4" />} onClick={() => setDeciding({ row: r, action: 'reject' })}>
                  Reject
                </Button>
              </div>
            );
          }}
        />
      </TableCard>
      <EntityFormModal
        open={deciding !== null}
        title={deciding?.action === 'approve' ? `Erase ${deciding.row.username}'s personal data?` : 'Reject this request?'}
        description={deciding?.action === 'approve' ? 'This cannot be undone. Their login is disabled.' : 'The person keeps their account and data.'}
        submitLabel={deciding?.action === 'approve' ? 'Erase data' : 'Reject'}
        size="md"
        initialValues={{ note: '', confirm: '' }}
        fields={[
          { name: 'note', label: 'Note', type: 'textarea', wide: true, maxLength: 2000, required: deciding?.action === 'reject', hint: 'Saved with the request.' },
          ...(deciding?.action === 'approve'
            ? [
                {
                  name: 'confirm',
                  label: `Type ${deciding.row.username} to confirm`,
                  required: true,
                  wide: true,
                  check: (v: string) => (v.trim() === deciding.row.username ? null : 'The name does not match.'),
                },
              ]
            : []),
        ]}
        onClose={() => setDeciding(null)}
        onSubmit={async (v) => {
          if (!deciding) return;
          await privacyApi.processDeletion(deciding.row.id, deciding.action, v.note.trim());
          toast.success(deciding.action === 'approve' ? 'Personal data erased' : 'Request rejected');
          setDeciding(null);
          query.reload();
        }}
      />
    </>
  );
}
