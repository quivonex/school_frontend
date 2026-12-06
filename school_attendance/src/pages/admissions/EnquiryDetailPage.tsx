import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Check, CreditCard, Pencil, Plus, Trash2, X } from 'lucide-react';
import { admissionsApi, type Payment } from '@/api/admissions';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency, formatDate, formatDateTime, humanize } from '@/utils/format';
import { mediaUrl } from '@/utils/media';
import { decimal } from '@/utils/validators';
import { AdmissionTabs } from './AdmissionTabs';
import { PAYMENT_TONE, STATUS_TONE, fullName } from './labels';
import { DecisionDialog } from './DecisionDialog';
import { BROCHURE_FILES } from './admissionFields';

export function EnquiryDetailPage() {
  return <RequireSchool>{(schoolId) => <EnquiryDetail schoolId={schoolId} />}</RequireSchool>;
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-800">{children || <span className="text-slate-400">-</span>}</dd>
    </div>
  );
}

const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Net banking', 'Cheque'].map((v) => ({ value: v, label: v }));

/** One brochure application: details, documents, approval and the brochure-fee payment. */
function EnquiryDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const query = useAsync(async () => (await admissionsApi.getBrochure(Number(id))).data, [id]);
  const b = query.data;
  const payment = useAsync(async () => {
    if (!b) return null;
    const res = await admissionsApi.paymentForBrochure(schoolId, b.brochure_id);
    return res.ok ? res.data : null;
  }, [b?.brochure_id, schoolId]);
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [recording, setRecording] = useState(false);
  useDocumentTitle(b ? fullName(b) : 'Enquiry');

  if (query.loading) return <PageLoader />;
  if (query.error || !b) return <ErrorState message={query.error ?? 'Enquiry not found.'} onRetry={query.reload} />;
  if (b.school_id !== schoolId) return <ErrorState message="This enquiry belongs to another school." />;

  const v = (k: string) => (b[k] === null || b[k] === undefined ? '' : String(b[k]));
  const canDecide = can('school_brochure/add_brochure_adm_approve/');

  return (
    <>
      <PageHeader
        title={fullName(b)}
        description={`Application ${b.brochure_id} · class ${b.class_applying_for}`}
        actions={
          <>
            {canDecide && b.status === 'Pending' && (
              <>
                <Button variant="success" leftIcon={<Check className="h-4 w-4" />} onClick={() => setDecision('approve')}>
                  Approve
                </Button>
                <Button variant="danger" leftIcon={<X className="h-4 w-4" />} onClick={() => setDecision('reject')}>
                  Reject
                </Button>
              </>
            )}
            {can('school_brochure/update_brochure/') && (
              <Link to={`/admissions/enquiries/${b.id}/edit`}>
                <Button variant="outline" leftIcon={<Pencil className="h-4 w-4" />}>
                  Edit
                </Button>
              </Link>
            )}
            {can('school_brochure/delete_brochure/') && (
              <Button variant="ghost" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />
      <AdmissionTabs />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Badge tone={STATUS_TONE[b.status]}>{b.status}</Badge>
        <Badge tone={b.is_paydone ? 'success' : 'neutral'}>{b.is_paydone ? 'Brochure fee paid' : 'Brochure fee not paid'}</Badge>
        <span className="text-xs text-slate-500">Received {formatDateTime(b.created_at)}</span>
      </div>
      {b.status === 'Rejected' && b.rejection_reason && (
        <Alert tone="danger" className="mb-5">
          Rejected: {b.rejection_reason}
        </Alert>
      )}
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Student" />
            <CardBody>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                <Item label="Date of birth">{formatDate(v('dob'))}</Item>
                <Item label="Gender">{v('gender')}</Item>
                <Item label="Mother tongue">{v('mother_tongue')}</Item>
                <Item label="Religion">{v('religion')}</Item>
                <Item label="Caste">{v('caste')}</Item>
                <Item label="Category">{v('category')}</Item>
                <Item label="Previous school">{v('previous_school_name')}</Item>
                <Item label="Previous standard">{v('previous_standard')}</Item>
                <Item label="Last year">{[v('last_year_percentage') && `${v('last_year_percentage')}%`, v('grade')].filter(Boolean).join(' · ')}</Item>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Parents & contact" />
            <CardBody>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                <Item label="Parent">{v('parents_full_name')}</Item>
                <Item label="Occupation">{v('parents_occupation')}</Item>
                <Item label="Contact">{[v('contact_number'), v('alt_contact_number')].filter(Boolean).join(' / ')}</Item>
                <Item label="E-mail">{v('email')}</Item>
                <Item label="Address">{[v('permanent_address'), v('pin_code')].filter(Boolean).join(' - ')}</Item>
                <Item label="Declarations">{b.confirm_information && b.agree_to_rules ? 'Confirmed' : 'Not confirmed'}</Item>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Documents" />
            <CardBody>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {BROCHURE_FILES.map((key) => {
                  const url = mediaUrl(b[key]);
                  return (
                    <Item key={key} label={humanize(key)}>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">
                          Open
                        </a>
                      ) : (
                        <span className="text-slate-400">Not uploaded</span>
                      )}
                    </Item>
                  );
                })}
              </dl>
            </CardBody>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader
            icon={<CreditCard className="h-5 w-5" />}
            title="Brochure fee payment"
            actions={
              !payment.loading &&
              !payment.data &&
              can('school_brochure/payment_retrieveAll/') && (
                <Button size="sm" variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setRecording(true)}>
                  Record
                </Button>
              )
            }
          />
          <CardBody>
            {payment.loading ? (
              <p className="text-sm text-slate-500">Loading...</p>
            ) : payment.data ? (
              <PaymentSummary schoolId={schoolId} brochureId={b.brochure_id} payment={payment.data} onChanged={() => (payment.reload(), query.reload())} />
            ) : (
              <p className="text-sm text-slate-500">No payment submitted for this application yet.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <DecisionDialog
        open={decision !== null}
        action={decision ?? 'approve'}
        count={1}
        onClose={() => setDecision(null)}
        onConfirm={async (reason) => {
          await admissionsApi.approve(b.id, decision ?? 'approve', reason);
          toast.success(decision === 'reject' ? 'Application rejected' : 'Application approved');
          setDecision(null);
          query.reload();
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this enquiry?"
        message="It is hidden from the lists (soft delete)."
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await admissionsApi.deleteBrochure(b.id);
            toast.success('Enquiry deleted');
            navigate('/admissions/enquiries', { replace: true });
          } catch (err) {
            toast.error('Could not delete', errorMessage(err));
            setConfirmDelete(false);
          }
        }}
      />
      <EntityFormModal
        open={recording}
        title="Record brochure fee payment"
        description="Saved as Pending. Mark it Completed after checking the money was received."
        size="md"
        submitLabel="Save payment"
        initialValues={{ fee_amount: '', payment_amount: '', payment_date: new Date().toISOString().slice(0, 10), payment_method: 'Cash', transaction_id: '' }}
        fields={[
          { name: 'fee_amount', label: 'Fee amount (₹)', inputMode: 'decimal', validators: [decimal] },
          { name: 'payment_amount', label: 'Amount paid (₹)', inputMode: 'decimal', required: true, validators: [decimal] },
          { name: 'payment_date', label: 'Payment date', type: 'date', required: true },
          { name: 'payment_method', label: 'Method', type: 'select', required: true, options: PAYMENT_METHODS },
          { name: 'transaction_id', label: 'Transaction / receipt no.', maxLength: 100, hint: 'Must be unique.' },
        ]}
        onClose={() => setRecording(false)}
        onSubmit={async (values) => {
          const payload: Record<string, unknown> = { school_id: schoolId, broucher: b.brochure_id, payment_status: 'Pending' };
          for (const [k, val] of Object.entries(values)) if (val) payload[k] = val;
          await admissionsApi.createPayment(payload);
          toast.success('Payment recorded');
          setRecording(false);
          payment.reload();
        }}
      />
    </>
  );
}

/** Payment of one application; an admin can mark it Completed (sets the brochure as paid) or Failed. */
export function PaymentSummary({ schoolId, brochureId, payment, onChanged }: { schoolId: number; brochureId: string; payment: Payment; onChanged: () => void }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [busy, setBusy] = useState<string | null>(null);
  const canSet = can('school_brochure/payment_update_list/');
  const set = async (status: 'Completed' | 'Failed') => {
    setBusy(status);
    try {
      await admissionsApi.updatePayment({ id: payment.id, school: schoolId, broucher: brochureId, payment_status: status });
      toast.success(`Payment marked ${status.toLowerCase()}`);
      onChanged();
    } catch (err) {
      toast.error('Could not update the payment', errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-3">
        <Item label="Status">
          <Badge tone={PAYMENT_TONE[payment.payment_status] ?? 'neutral'}>{payment.payment_status}</Badge>
        </Item>
        <Item label="Amount">{formatCurrency(payment.payment_amount)}</Item>
        <Item label="Fee">{payment.fee_amount ? formatCurrency(payment.fee_amount) : ''}</Item>
        <Item label="Date">{formatDate(payment.payment_date)}</Item>
        <Item label="Method">{payment.payment_method}</Item>
        <Item label="Transaction">{payment.transaction_id ?? ''}</Item>
      </dl>
      {canSet && payment.payment_status !== 'Completed' && (
        <div className="flex gap-2">
          <Button size="sm" variant="success" loading={busy === 'Completed'} disabled={!!busy} onClick={() => set('Completed')}>
            Mark completed
          </Button>
          {payment.payment_status !== 'Failed' && (
            <Button size="sm" variant="outline" loading={busy === 'Failed'} disabled={!!busy} onClick={() => set('Failed')}>
              Mark failed
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
