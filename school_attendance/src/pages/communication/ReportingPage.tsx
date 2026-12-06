import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { communicationApi, type ReportingRequest } from '@/api/communication';
import { Alert, Badge, Button, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, TableCard, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useSchool } from '@/school/SchoolContext';
import { formatDateTime } from '@/utils/format';
import { CommunicationTabs } from './CommunicationBits';

/**
 * Teacher reporting requests (super admin). Approving marks the teacher's reporting as complete
 * on the teacher profile (backend rule).
 *
 * superuser/Treporting-request/update/ is not listed in the backend access policy, but the
 * super admin passes every policy check (and the view itself is super-admin only), so the review
 * works for the super admin, the only role that sees this page.
 */
export function ReportingPage() {
  useDocumentTitle('Teacher reporting');
  const toast = useToast();
  const { can } = usePermissions();
  const canReview = can('superuser/Treporting-request/update/');
  const { schools } = useSchool();
  const query = useAsync(() => communicationApi.reportingRequests(), []);
  const [status, setStatus] = useState('Pending');
  const [deciding, setDeciding] = useState<{ row: ReportingRequest; status: 'Approved' | 'Rejected' } | null>(null);
  const rows = useMemo(() => (query.data ?? []).filter((r) => (status ? r.status === status : true)).sort((a, b) => b.requested_at.localeCompare(a.requested_at)), [query.data, status]);
  const columns: Column<ReportingRequest>[] = [
    { key: 'teacher', header: 'Teacher', render: (r) => <span className="font-medium text-slate-900">{String(r.teacher)}</span> },
    { key: 'school', header: 'School', render: (r) => schools.find((s) => s.id === r.school)?.school_name ?? (r.school ? `School #${r.school}` : '-') },
    { key: 'requested_at', header: 'Requested', render: (r) => formatDateTime(r.requested_at) },
    { key: 'status', header: 'Status', render: (r) => <Badge tone={r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}>{r.status}</Badge> },
    { key: 'remarks', header: 'Remarks', hideOnMobile: true },
  ];
  return (
    <>
      <PageHeader title="Teacher reporting" description="New teachers ask to report at their school; approve or reject the request." />
      <CommunicationTabs />
      {!canReview && (
        <Alert tone="warning" className="mb-4">
          Approving or rejecting is only possible for the super admin. Requests are shown read-only.
        </Alert>
      )}
      <TableCard
        toolbar={
          <Select
            className="sm:w-40"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={['Pending', 'Approved', 'Rejected'].map((s) => ({ value: s, label: s }))}
            placeholder="All"
            aria-label="Status"
          />
        }
      >
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          loading={query.loading}
          error={query.error}
          onRetry={query.reload}
          emptyTitle="No requests"
          actions={(r) =>
            canReview &&
            r.status === 'Pending' && (
              <div className="flex gap-1">
                <Button size="sm" variant="outline" leftIcon={<Check className="h-4 w-4" />} onClick={() => setDeciding({ row: r, status: 'Approved' })}>
                  Approve
                </Button>
                <Button size="sm" variant="outline" leftIcon={<X className="h-4 w-4" />} onClick={() => setDeciding({ row: r, status: 'Rejected' })}>
                  Reject
                </Button>
              </div>
            )
          }
        />
      </TableCard>
      <EntityFormModal
        open={deciding !== null}
        title={deciding?.status === 'Approved' ? 'Approve reporting' : 'Reject reporting'}
        description={deciding ? String(deciding.row.teacher) : undefined}
        submitLabel={deciding?.status === 'Approved' ? 'Approve' : 'Reject'}
        size="md"
        initialValues={{ remarks: '' }}
        fields={[{ name: 'remarks', label: 'Remarks', type: 'textarea', required: deciding?.status === 'Rejected', wide: true }]}
        onClose={() => setDeciding(null)}
        onSubmit={async (v) => {
          if (!deciding) return;
          await communicationApi.reviewReporting(deciding.row.id, deciding.status, v.remarks.trim());
          toast.success(deciding.status === 'Approved' ? 'Request approved' : 'Request rejected');
          setDeciding(null);
          query.reload();
        }}
      />
    </>
  );
}
