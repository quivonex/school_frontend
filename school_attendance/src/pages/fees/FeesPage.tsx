import { useMemo, useState } from 'react';
import { CircleAlert, Download, IndianRupee, Plus, Receipt, Users, Wallet } from 'lucide-react';
import { PAYMENT_METHODS, amount, feesApi, type ClassFeeRow, type FeeInstallment, type FeeRecord, type FeeStructure } from '@/api/fees';
import { Button, Card, CardBody, Combobox, EmptyState, ErrorState, FormField, Modal, PageHeader, PageLoader, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency } from '@/utils/format';
import { SummaryCards } from '../attendance/AttendanceBits';
import { downloadText, todayIso } from '../attendance/attendanceCodes';
import { FeeStatusBadge, FeesTabs } from './FeeBits';
import { useYearIds } from './useYearIds';
import { FeeRecordDetails } from './FeeRecordDetails';
import { MyFees } from './MyFees';
import { BulkFeeDialog } from './BulkFeeDialog';
import { classFeeSummary, paymentError, structureLabel, sumAmounts } from './feeUtils';

export function FeesPage() {
  useDocumentTitle('Fees');
  const { role } = usePermissions();
  return <RequireSchool>{(schoolId) => (role === 'STUDENT' ? <MyFees schoolId={schoolId} /> : <ClassFees schoolId={schoolId} />)}</RequireSchool>;
}

const fullName = (s: ClassFeeRow['student']) => [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(' ');

/**
 * Fees of one class for one academic year (fee-history returns every student of the class with
 * their fee records and payments, so the summary covers the whole class). Admins assign a fee
 * structure and record offline / online payments; there is no payment gateway.
 */
function ClassFees({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const { school } = useSchool();
  const canAssign = can('feeStucture/fee-record/create/');
  const canBulkAssign = can('feeStucture/fee-record/bulk-assign/');
  const [bulkOpen, setBulkOpen] = useState(false);
  const canPay = can('feeStucture/installment/create/');
  const canEditPayment = can('feeStucture/installment/update/');
  const years = useYearIds(schoolId);
  const classrooms = useClassrooms(schoolId);
  const [yearPick, setYearPick] = useState('');
  const [classId, setClassId] = useState('');
  const yearId = Number(yearPick) || years.currentId;
  const yearName = years.nameOf(yearId);
  const room = classrooms.find(Number(classId) || null);

  const structures = useAsync(() => feesApi.structures(schoolId), [schoolId]);
  const data = useAsync(async () => (room && yearId ? feesApi.classFees(schoolId, room.standard, room.division, yearId) : null), [schoolId, room?.id, yearId]);
  const byStructure = useMemo(() => new Map((structures.data ?? []).map((s) => [s.id, s])), [structures.data]);
  const available: FeeStructure[] = (structures.data ?? []).filter((s) => s.year === yearId && room && s.standard === room.standard);
  const rows = useMemo(() => (data.data ?? []).slice().sort((a, b) => String(a.student.roll_number).localeCompare(String(b.student.roll_number), 'en', { numeric: true })), [data.data]);
  const table = useClientTable(rows, (r) => `${fullName(r.student)} ${r.student.roll_number ?? ''}`, 25);
  const summary = classFeeSummary(rows);

  const [assigning, setAssigning] = useState<ClassFeeRow | null>(null);
  const [paying, setPaying] = useState<{ row: ClassFeeRow; record: FeeRecord } | null>(null);
  const [viewing, setViewing] = useState<ClassFeeRow | null>(null);
  const [editing, setEditing] = useState<{ record: FeeRecord; payment: FeeInstallment } | null>(null);
  const viewingRow = viewing ? (rows.find((r) => r.student.id === viewing.student.id) ?? viewing) : null;

  // The backend finds a payment by transaction id without checking it is unique, so the form
  // refuses an id already used in this class and only unique ids can be edited.
  const txCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) for (const f of r.fee_records) for (const p of f.installments) if (p.transaction_id) m.set(p.transaction_id, (m.get(p.transaction_id) ?? 0) + 1);
    return m;
  }, [rows]);
  const titleOf = (rec: FeeRecord) => structureLabel(byStructure.get(rec.fee_structure), years.nameOf(rec.Year));
  const totalOf = (rec: FeeRecord) => byStructure.get(rec.fee_structure)?.Total_amount ?? null;
  const unassigned = (r: ClassFeeRow) => available.filter((s) => !r.fee_records.some((f) => f.fee_structure === s.id));

  const csv = () => {
    const head = ['Roll', 'Student', 'Fee', 'Total', 'Paid', 'Pending', 'Status'];
    const lines = rows.flatMap((r) =>
      r.fee_records.length
        ? r.fee_records.map((f) => [r.student.roll_number ?? '', fullName(r.student), titleOf(f), amount(totalOf(f)), amount(f.paying_amount), amount(f.pending_fee), f.status])
        : [[r.student.roll_number ?? '', fullName(r.student), 'Not assigned', '', '', '', '']],
    );
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    downloadText(`fees_${room?.standard}-${room?.division}_${yearName}.csv`, [head, ...lines].map((l) => l.map(esc).join(',')).join('\n'));
  };

  const columns: Column<ClassFeeRow>[] = [
    { key: 'roll', header: 'Roll', render: (r) => r.student.roll_number ?? '-', sortValue: (r) => Number(r.student.roll_number) || 0 },
    {
      key: 'student',
      header: 'Student',
      render: (r) => (
        <span className="font-medium text-slate-900">
          {fullName(r.student)}
          {!r.student.is_active && <span className="ml-1.5 text-xs font-normal text-slate-400">(inactive)</span>}
        </span>
      ),
      sortValue: (r) => fullName(r.student),
    },
    {
      key: 'fee',
      header: 'Fee',
      render: (r) => (r.fee_records.length ? r.fee_records.map((f) => titleOf(f)).join(', ') : <span className="text-slate-400">Not assigned</span>),
      hideOnMobile: true,
    },
    { key: 'paid', header: 'Paid', align: 'right', render: (r) => (r.fee_records.length ? formatCurrency(sumAmounts(r.fee_records.map((f) => f.paying_amount))) : '-') },
    { key: 'pending', header: 'Pending', align: 'right', render: (r) => (r.fee_records.length ? formatCurrency(sumAmounts(r.fee_records.map((f) => f.pending_fee))) : '-') },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (r.fee_records.length ? <FeeStatusBadge status={r.fee_records.every((f) => f.status === 'complete') ? 'complete' : 'incomplete'} /> : '-'),
    },
  ];

  return (
    <>
      <PageHeader
        title="Student fees"
        description="Assign fee structures, record payments made at the office or online, and print receipts."
        actions={
          <div className="flex flex-wrap gap-2">
            {canBulkAssign && room && yearId && !data.loading && !data.error && available.length > 0 && rows.some((r) => r.student.is_active && unassigned(r).length > 0) && (
              <Button leftIcon={<Users className="h-4 w-4" />} onClick={() => setBulkOpen(true)}>Bulk Assign</Button>
            )}
            {rows.length > 0 && <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={csv}>Download CSV</Button>}
          </div>
        }
      />
      <FeesTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <FormField label="Academic year">
            <Combobox
              value={yearId ? String(yearId) : ''}
              onChange={(v) => {
                setYearPick(v);
                setClassId('');
              }}
              options={years.options}
              loading={years.loading}
            />
          </FormField>
          <FormField label="Class">
            <Combobox value={classId} onChange={setClassId} options={classrooms.classroomOptions(yearName || undefined)} loading={classrooms.loading} />
          </FormField>
        </CardBody>
      </Card>

      {!room || !yearId ? (
        <Card>
          <EmptyState icon={<Receipt className="h-6 w-6" />} title="Choose a year and a class" />
        </Card>
      ) : data.loading && !data.data ? (
        <PageLoader />
      ) : data.error ? (
        <ErrorState message={data.error} onRetry={data.reload} />
      ) : (
        <>
          <SummaryCards
            items={[
              { label: 'Students', value: summary.students, icon: <Users className="h-5 w-5" />, hint: `${summary.notAssigned} without a fee` },
              { label: 'Collected', value: formatCurrency(summary.paid), tone: 'emerald', icon: <Wallet className="h-5 w-5" /> },
              { label: 'Pending', value: formatCurrency(summary.pending), tone: 'amber', icon: <IndianRupee className="h-5 w-5" /> },
              { label: 'Not fully paid', value: summary.incomplete, tone: 'rose', icon: <CircleAlert className="h-5 w-5" />, hint: 'Fee records' },
            ]}
          />
          {available.length === 0 && !structures.loading && (
            <p className="mb-3 text-sm text-amber-700">No fee structure for standard {room.standard} in {yearName}. Add one under Fee structures to assign fees.</p>
          )}
          <TableCard
            toolbar={<SearchInput value={table.search} onChange={table.setSearch} placeholder="Search student or roll number" className="w-full sm:w-72" />}
            footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
          >
            <DataTable
              columns={columns}
              rows={table.pageRows}
              rowKey={(r) => r.student.id}
              emptyTitle="No students in this class"
              onRowClick={(r) => setViewing(r)}
              actions={(r) => {
                const open = r.fee_records.find((f) => f.status !== 'complete' && amount(f.pending_fee) > 0);
                return (
                  <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {canPay && open && (
                      <Button size="sm" leftIcon={<IndianRupee className="h-4 w-4" />} onClick={() => setPaying({ row: r, record: open })}>
                        Pay
                      </Button>
                    )}
                    {canAssign && r.student.is_active && unassigned(r).length > 0 && (
                      <Button size="sm" variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAssigning(r)}>
                        Assign
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setViewing(r)}>
                      Details
                    </Button>
                  </div>
                );
              }}
            />
          </TableCard>
        </>
      )}

      {/* Details: every fee record of the student with payments */}
      <Modal open={viewingRow !== null} onClose={() => setViewing(null)} title={viewingRow ? fullName(viewingRow.student) : ''} description={room ? `Class ${room.standard} - ${room.division} · ${yearName}` : undefined} size="lg">
        {viewingRow && (
          <div className="space-y-4">
            {viewingRow.fee_records.length === 0 ? (
              <EmptyState title="No fee assigned" description={canAssign && available.length ? 'Use Assign to add a fee structure.' : undefined} />
            ) : (
              viewingRow.fee_records.map((f) => (
                <div key={f.id} className="space-y-2">
                  <FeeRecordDetails
                    record={f}
                    title={titleOf(f)}
                    total={totalOf(f)}
                    receipt={{ schoolName: school?.school_name ?? 'School', studentName: fullName(viewingRow.student), className: `${viewingRow.student.standard} - ${viewingRow.student.division}`, rollNumber: viewingRow.student.roll_number }}
                    onEditPayment={canEditPayment ? (p) => setEditing({ record: f, payment: p }) : undefined}
                    canEdit={(p) => !!p.transaction_id && txCount.get(p.transaction_id) === 1}
                  />
                  {canPay && f.status !== 'complete' && amount(f.pending_fee) > 0 && (
                    <Button size="sm" leftIcon={<IndianRupee className="h-4 w-4" />} onClick={() => setPaying({ row: viewingRow, record: f })}>
                      Record a payment
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      {bulkOpen && room && yearId && (
        <BulkFeeDialog key={`${schoolId}-${room.id}-${yearId}`} schoolId={schoolId} classroomId={room.id} yearId={yearId}
          classLabel={`${room.standard} - ${room.division} · ${yearName}`} rows={rows} structures={available}
          onClose={() => setBulkOpen(false)} onAssigned={() => { setBulkOpen(false); data.reload(); }} />
      )}

      {/* Assign a fee structure */}
      <EntityFormModal
        open={assigning !== null}
        title="Assign fee"
        description={assigning ? fullName(assigning.student) : undefined}
        submitLabel="Assign"
        size="md"
        initialValues={{ fee_structure: assigning && unassigned(assigning)[0] ? String(unassigned(assigning)[0].id) : '', remark: '' }}
        fields={[
          {
            name: 'fee_structure',
            label: 'Fee structure',
            type: 'select',
            required: true,
            wide: true,
            options: (assigning ? unassigned(assigning) : []).map((s) => ({ value: String(s.id), label: `${structureLabel(s, yearName)} · ${formatCurrency(s.Total_amount)}` })),
          },
          { name: 'remark', label: 'Remark', wide: true, maxLength: 200 },
        ]}
        onClose={() => setAssigning(null)}
        onSubmit={async (v) => {
          if (!assigning || !yearId) return;
          await feesApi.assign({ school: schoolId, student: assigning.student.id, fee_structure: Number(v.fee_structure), Year: yearId, ...(v.remark.trim() ? { remark: v.remark.trim() } : {}) });
          toast.success('Fee assigned');
          setAssigning(null);
          data.reload();
        }}
      />

      {/* Record a payment */}
      <EntityFormModal
        open={paying !== null}
        title="Record a payment"
        description={paying ? `${fullName(paying.row.student)} · ${titleOf(paying.record)} · pending ${formatCurrency(paying.record.pending_fee)}` : undefined}
        submitLabel="Save payment"
        size="md"
        initialValues={{ amount_paid: '', paid_on: todayIso(), paid_via: 'offline', transaction_id: '', remark: '' }}
        fields={[
          { name: 'amount_paid', label: 'Amount (₹)', required: true, inputMode: 'decimal', check: (v) => paymentError(v, paying?.record.pending_fee) },
          { name: 'paid_on', label: 'Paid on', type: 'date', required: true, check: (v) => (v > todayIso() ? 'The date cannot be in the future.' : null) },
          { name: 'paid_via', label: 'Method', type: 'select', required: true, options: PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label })), wide: true },
          { name: 'transaction_id', label: 'Transaction / receipt no.', wide: true, maxLength: 100, hint: 'Needed to correct this payment later.', check: (v) => (v.trim() && txCount.has(v.trim()) ? 'This transaction id is already used.' : null) },
          { name: 'remark', label: 'Remark', wide: true, maxLength: 200 },
        ]}
        onClose={() => setPaying(null)}
        onSubmit={async (v) => {
          if (!paying) return;
          await feesApi.pay({
            school: schoolId,
            fee_record: paying.record.id,
            amount_paid: v.amount_paid.trim(),
            paid_on: v.paid_on,
            paid_via: v.paid_via,
            ...(v.transaction_id.trim() ? { transaction_id: v.transaction_id.trim() } : {}),
            ...(v.remark.trim() ? { remark: v.remark.trim() } : {}),
          });
          toast.success('Payment saved', 'The pending fee was updated by the server.');
          setPaying(null);
          data.reload();
        }}
      />

      {/* Correct a payment (found by its transaction id) */}
      <EntityFormModal
        open={editing !== null}
        title="Edit payment"
        description={editing ? `Transaction ${editing.payment.transaction_id}` : undefined}
        size="md"
        initialValues={{ amount_paid: editing ? String(amount(editing.payment.amount_paid)) : '', paid_on: editing?.payment.paid_on ?? '', paid_via: editing?.payment.paid_via ?? 'offline', remark: editing?.payment.remark ?? '' }}
        fields={[
          // The payment being edited is part of the paid amount, so it may go up to pending + its own amount.
          { name: 'amount_paid', label: 'Amount (₹)', required: true, inputMode: 'decimal', check: (v) => (editing ? paymentError(v, sumAmounts([editing.record.pending_fee, editing.payment.amount_paid])) : null) },
          { name: 'paid_on', label: 'Paid on', type: 'date', required: true, check: (v) => (v > todayIso() ? 'The date cannot be in the future.' : null) },
          { name: 'paid_via', label: 'Method', type: 'select', required: true, options: PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label })), wide: true },
          { name: 'remark', label: 'Remark', wide: true, maxLength: 200 },
        ]}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          if (!editing?.payment.transaction_id) return;
          await feesApi.updatePayment({ school: schoolId, transaction_id: editing.payment.transaction_id, amount_paid: v.amount_paid.trim(), paid_on: v.paid_on, paid_via: v.paid_via, remark: v.remark.trim() });
          toast.success('Payment updated');
          setEditing(null);
          data.reload();
        }}
      />
    </>
  );
}
