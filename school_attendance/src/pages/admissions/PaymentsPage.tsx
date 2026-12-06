import { useMemo, useState } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import { PAYMENT_STATUSES, admissionsApi, type Payment } from '@/api/admissions';
import { Badge, Button, Checkbox, ConfirmDialog, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { errorMessage } from '@/api/errors';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency, formatDate } from '@/utils/format';
import { AdmissionTabs } from './AdmissionTabs';
import { PAYMENT_TONE } from './labels';

export function PaymentsPage() {
  useDocumentTitle('Brochure payments');
  return <RequireSchool>{(schoolId) => <Payments schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Brochure-fee payments. Parents submit them as Pending from the public page; an admin checks
 * them and marks Completed (the enquiry becomes "paid") or Failed, one by one or in bulk.
 */
function Payments({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const canSet = can('school_brochure/payment_update_list/');
  const { data, loading, error, reload } = useAsync(
    async () => (await admissionsApi.payments(schoolId)).slice().sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id),
    [schoolId],
  );
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulk, setBulk] = useState<'Completed' | 'Failed' | null>(null);

  const methods = useMemo(() => Array.from(new Set((data ?? []).map((p) => p.payment_method).filter(Boolean))).map((m) => ({ value: m, label: m })), [data]);
  const filtered = useMemo(() => (data ?? []).filter((p) => (!status || p.payment_status === status) && (!method || p.payment_method === method)), [data, status, method]);
  const table = useClientTable<Payment>(filtered, (p) => `${p.broucher ?? ''} ${p.transaction_id ?? ''} ${p.payment_amount ?? ''}`, 25);
  const total = filtered.filter((p) => p.payment_status === 'Completed').reduce((sum, p) => sum + Number(p.payment_amount || 0), 0);

  const toggle = (id: number, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const selectable = table.pageRows.filter((p) => p.payment_status !== 'Completed');

  const columns: Column<Payment>[] = [
    ...(canSet
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                label={<span className="sr-only">Select all on this page</span>}
                checked={selectable.length > 0 && selectable.every((p) => selected.has(p.id))}
                disabled={selectable.length === 0}
                onChange={(e) => selectable.forEach((p) => toggle(p.id, e.target.checked))}
              />
            ),
            render: (p: Payment) =>
              p.payment_status !== 'Completed' ? (
                <Checkbox label={<span className="sr-only">Select payment {p.id}</span>} checked={selected.has(p.id)} onChange={(e) => toggle(p.id, e.target.checked)} />
              ) : null,
          } satisfies Column<Payment>,
        ]
      : []),
    { key: 'payment_date', header: 'Date', render: (p) => formatDate(p.payment_date), sortValue: (p) => p.payment_date },
    { key: 'broucher', header: 'Application ID' },
    { key: 'payment_amount', header: 'Amount', align: 'right', render: (p) => formatCurrency(p.payment_amount), sortValue: (p) => Number(p.payment_amount || 0) },
    { key: 'payment_method', header: 'Method', hideOnMobile: true },
    { key: 'transaction_id', header: 'Transaction', hideOnMobile: true },
    { key: 'payment_status', header: 'Status', render: (p) => <Badge tone={PAYMENT_TONE[p.payment_status] ?? 'neutral'}>{p.payment_status}</Badge> },
  ];

  return (
    <>
      <PageHeader
        title="Brochure payments"
        description={`Completed in this view: ${formatCurrency(total)}`}
        actions={
          canSet &&
          selected.size > 0 && (
            <>
              <Button variant="success" leftIcon={<CircleCheck className="h-4 w-4" />} onClick={() => setBulk('Completed')}>
                Mark {selected.size} completed
              </Button>
              <Button variant="outline" leftIcon={<CircleX className="h-4 w-4" />} onClick={() => setBulk('Failed')}>
                Mark failed
              </Button>
            </>
          )
        }
      />
      <AdmissionTabs />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search application or transaction ID" className="w-full sm:w-72" />
            <Select className="sm:w-36" value={status} onChange={(e) => setStatus(e.target.value)} options={PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))} placeholder="Any status" aria-label="Status" />
            <Select className="sm:w-36" value={method} onChange={(e) => setMethod(e.target.value)} options={methods} placeholder="Any method" aria-label="Method" />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable columns={columns} rows={table.pageRows} rowKey={(p) => p.id} loading={loading} error={error} onRetry={reload} emptyTitle="No payments" />
      </TableCard>
      <ConfirmDialog
        open={bulk !== null}
        tone={bulk === 'Completed' ? 'primary' : 'danger'}
        title={`Mark ${selected.size} payment(s) ${bulk?.toLowerCase()}?`}
        message={bulk === 'Completed' ? 'Check that the money was received. The matching enquiries are marked as paid.' : 'The parent will need to pay again.'}
        confirmLabel={bulk === 'Completed' ? 'Mark completed' : 'Mark failed'}
        onCancel={() => setBulk(null)}
        onConfirm={async () => {
          if (!bulk) return;
          try {
            await admissionsApi.updatePayments(Array.from(selected).map((id) => ({ id, payment_status: bulk })));
            toast.success('Payments updated');
            setSelected(new Set());
            reload();
          } catch (err) {
            toast.error('Could not update the payments', errorMessage(err));
          } finally {
            setBulk(null);
          }
        }}
      />
    </>
  );
}
