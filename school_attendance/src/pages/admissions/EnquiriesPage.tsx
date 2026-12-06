import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Check, Eye, X } from 'lucide-react';
import { admissionsApi, type Brochure } from '@/api/admissions';
import type { Filters } from '@/api/schools';
import { Badge, Button, Checkbox, IconButton, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, type Column } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { AdmissionTabs } from './AdmissionTabs';
import { STATUS_TONE, fullName } from './labels';
import { DecisionDialog } from './DecisionDialog';

const SEARCH_FIELDS = [
  { value: 'first_name__icontains', label: 'First name' },
  { value: 'last_name__icontains', label: 'Last name' },
  { value: 'brochure_id__icontains', label: 'Application ID' },
  { value: 'contact_number__icontains', label: 'Contact number' },
  { value: 'class_applying_for__iexact', label: 'Class' },
];

export function EnquiriesPage() {
  useDocumentTitle('Enquiries');
  return <RequireSchool>{(schoolId) => <Enquiries schoolId={schoolId} />}</RequireSchool>;
}

/** Brochure applications: server filter + pagination, single and bulk approve / reject. */
function Enquiries({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const [searchField, setSearchField] = useState('first_name__icontains');
  const [search, setSearch] = useState('');
  const [paid, setPaid] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [decision, setDecision] = useState<{ action: 'approve' | 'reject'; ids: number[] } | null>(null);
  const canDecide = can('school_brochure/add_brochure_adm_approve/');

  const filters: Filters = { school_id: schoolId, is_active: true };
  if (status) filters.status = status;
  if (paid) filters.is_paydone = paid === 'paid';
  if (search.trim()) filters[searchField] = search.trim();

  const { data, loading, error, reload } = useAsync(
    () => admissionsApi.filterBrochures(filters, { page, page_size: pageSize }),
    [schoolId, status, paid, searchField, search, page, pageSize],
  );
  const rows = data?.data ?? [];
  const pendingOnPage = rows.filter((r) => r.status === 'Pending');

  const setStatus = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
    setPage(1);
    setSelected(new Set());
  };
  const toggle = (id: number, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const columns: Column<Brochure>[] = [
    ...(canDecide
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                label={<span className="sr-only">Select all pending on this page</span>}
                checked={pendingOnPage.length > 0 && pendingOnPage.every((r) => selected.has(r.id))}
                disabled={pendingOnPage.length === 0}
                onChange={(e) => pendingOnPage.forEach((r) => toggle(r.id, e.target.checked))}
              />
            ),
            render: (r: Brochure) =>
              r.status === 'Pending' ? (
                <span onClick={(e) => e.stopPropagation()}>
                  <Checkbox label={<span className="sr-only">Select {fullName(r)}</span>} checked={selected.has(r.id)} onChange={(e) => toggle(r.id, e.target.checked)} />
                </span>
              ) : null,
          } satisfies Column<Brochure>,
        ]
      : []),
    {
      key: 'name',
      header: 'Student',
      sortValue: (r) => fullName(r),
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{fullName(r)}</p>
          <p className="text-xs text-slate-500">{r.brochure_id}</p>
        </div>
      ),
    },
    { key: 'class_applying_for', header: 'Class', sortValue: (r) => r.class_applying_for },
    {
      key: 'contact',
      header: 'Parent',
      hideOnMobile: true,
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate">{String(r.parents_full_name ?? '')}</p>
          <p className="text-xs text-slate-500">{r.contact_number}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span className="flex flex-wrap gap-1">
          <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
          <Badge tone={r.is_paydone ? 'success' : 'neutral'}>{r.is_paydone ? 'Paid' : 'Unpaid'}</Badge>
        </span>
      ),
    },
    { key: 'created_at', header: 'Received', hideOnMobile: true, render: (r) => formatDateTime(r.created_at), sortValue: (r) => String(r.created_at ?? '') },
  ];

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Brochure applications sent by parents from the public enquiry page."
        actions={
          canDecide &&
          selected.size > 0 && (
            <>
              <Button variant="success" leftIcon={<Check className="h-4 w-4" />} onClick={() => setDecision({ action: 'approve', ids: Array.from(selected) })}>
                Approve {selected.size}
              </Button>
              <Button variant="danger" leftIcon={<X className="h-4 w-4" />} onClick={() => setDecision({ action: 'reject', ids: Array.from(selected) })}>
                Reject {selected.size}
              </Button>
            </>
          )
        }
      />
      <AdmissionTabs />
      <TableCard
        toolbar={
          <>
            <div className="flex w-full gap-2 sm:w-auto">
              <Select className="w-36" value={searchField} onChange={(e) => setSearchField(e.target.value)} options={SEARCH_FIELDS} aria-label="Search in" />
              <SearchInput
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Search enquiries"
                className="min-w-0 flex-1 sm:w-56"
              />
            </div>
            <Select
              className="sm:w-36"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={['Pending', 'Approved', 'Rejected'].map((s) => ({ value: s, label: s }))}
              placeholder="Any status"
              aria-label="Status"
            />
            <Select
              className="sm:w-32"
              value={paid}
              onChange={(e) => {
                setPaid(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'paid', label: 'Fee paid' },
                { value: 'unpaid', label: 'Fee unpaid' },
              ]}
              placeholder="Any fee"
              aria-label="Fee"
            />
          </>
        }
        footer={
          <Pagination
            meta={data?.pagination ?? null}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            disabled={loading}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No enquiries found"
          emptyDescription="Share the public enquiry link from the Overview tab."
          onRowClick={(r) => navigate(`/admissions/enquiries/${r.id}`)}
          actions={(r) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/admissions/enquiries/${r.id}`)} />
              {canDecide && r.status === 'Pending' && (
                <>
                  <IconButton label="Approve" tone="primary" icon={<Check className="h-4 w-4" />} onClick={() => setDecision({ action: 'approve', ids: [r.id] })} />
                  <IconButton label="Reject" tone="danger" icon={<X className="h-4 w-4" />} onClick={() => setDecision({ action: 'reject', ids: [r.id] })} />
                </>
              )}
            </>
          )}
        />
      </TableCard>
      <DecisionDialog
        open={decision !== null}
        action={decision?.action ?? 'approve'}
        count={decision?.ids.length ?? 0}
        onClose={() => setDecision(null)}
        onConfirm={async (reason) => {
          if (!decision) return;
          if (decision.ids.length === 1) await admissionsApi.approve(decision.ids[0], decision.action, reason);
          else await admissionsApi.approveMany(decision.ids, decision.action, reason);
          toast.success(decision.action === 'approve' ? 'Approved' : 'Rejected', `${decision.ids.length} application(s) updated.`);
          setDecision(null);
          setSelected(new Set());
          reload();
        }}
      />
    </>
  );
}
