import { IndianRupee, Receipt, Wallet } from 'lucide-react';
import { feesApi, type FeeStructure } from '@/api/fees';
import { Alert, Card, EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { useAuth } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent } from '@/hooks/useAcademics';
import { formatCurrency } from '@/utils/format';
import { SummaryCards } from '../attendance/AttendanceBits';
import { FeeRecordDetails } from './FeeRecordDetails';
import { structureLabel, sumAmounts } from './feeUtils';

/** A student's own fee records (fee-record/retrieve_student) with payments and receipts. */
export function MyFees({ schoolId }: { schoolId: number }) {
  const { user } = useAuth();
  const { school } = useSchool();
  const me = useMyStudent();
  const studentId = user?.profile_id ?? null;
  const query = useAsync(async () => {
    if (!studentId) return { records: [], structures: new Map<number, FeeStructure>() };
    const records = await feesApi.studentFees(schoolId, studentId);
    // Students may read a structure by id (not the full list).
    const ids = Array.from(new Set(records.map((r) => r.fee_structure)));
    const list = await Promise.all(ids.map((id) => feesApi.getStructure(schoolId, id).catch(() => null)));
    return { records, structures: new Map(list.filter((s): s is FeeStructure => !!s).map((s) => [s.id, s])) };
  }, [schoolId, studentId]);
  const records = (query.data?.records ?? []).slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  const st = me.data;
  const name = st ? [st.first_name, st.middle_name, st.last_name].filter(Boolean).join(' ') : (user?.username ?? '');

  return (
    <>
      <PageHeader title="My fees" description="Your fees, payments and receipts. Payments are made at the school office." />
      {!studentId ? (
        <Alert tone="warning">Your login is not linked to a student profile.</Alert>
      ) : query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : records.length === 0 ? (
        <Card>
          <EmptyState icon={<Receipt className="h-6 w-6" />} title="No fees assigned yet" />
        </Card>
      ) : (
        <>
          <SummaryCards
            items={[
              { label: 'Fee records', value: records.length, icon: <Receipt className="h-5 w-5" /> },
              { label: 'Paid', value: formatCurrency(sumAmounts(records.map((r) => r.paying_amount))), tone: 'emerald', icon: <Wallet className="h-5 w-5" /> },
              { label: 'Pending', value: formatCurrency(sumAmounts(records.map((r) => r.pending_fee))), tone: 'amber', icon: <IndianRupee className="h-5 w-5" /> },
            ]}
          />
          <div className="space-y-4">
            {records.map((r) => {
              const s = query.data?.structures.get(r.fee_structure);
              return (
                <Card key={r.id} className="p-0">
                  <FeeRecordDetails
                    record={r}
                    title={structureLabel(s ?? { standard: st?.standard ?? null }, '')}
                    total={s?.Total_amount ?? null}
                    receipt={{ schoolName: school?.school_name ?? 'School', studentName: name, className: st ? `${st.standard} - ${st.division}` : '', rollNumber: st?.roll_number }}
                  />
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
