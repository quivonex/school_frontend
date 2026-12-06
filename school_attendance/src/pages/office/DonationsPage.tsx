import { HandHeart, IndianRupee } from 'lucide-react';
import { DONATION_TYPES, officeApi, type Donation } from '@/api/office';
import { Badge } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency, formatDate } from '@/utils/format';
import { decimal } from '@/utils/validators';
import { SummaryCards } from '../attendance/AttendanceBits';
import { sumAmounts } from '../fees/feeUtils';
import { OfficeTabs } from './OfficeBits';

export function DonationsPage() {
  useDocumentTitle('Donations');
  return <RequireSchool>{(schoolId) => <Donations schoolId={schoolId} />}</RequireSchool>;
}

/** Donation register (admins). The donation date is set by the server. */
function Donations({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const all = useAsync(() => officeApi.donations(schoolId), [schoolId]);
  const list = all.data ?? [];
  return (
    <CrudPage<Donation>
      title="Donations"
      description="Cash, items and services received by the school."
      noun="donation"
      deps={[schoolId]}
      load={() => officeApi.donations(schoolId)}
      rowKey={(d) => d.id}
      sort={(a, b) => b.donation_date.localeCompare(a.donation_date)}
      searchText={(d) => `${d.donor_name} ${d.donation_details} ${d.received_by}`}
      intro={
        <>
          <OfficeTabs />
          <SummaryCards
            items={[
              { label: 'Donations', value: list.length, icon: <HandHeart className="h-5 w-5" /> },
              { label: 'Estimated value', value: formatCurrency(sumAmounts(list.map((d) => d.estimated_value))), tone: 'emerald', icon: <IndianRupee className="h-5 w-5" />, hint: 'Sum of the values entered' },
            ]}
          />
        </>
      }
      columns={[
        { key: 'donor_name', header: 'Donor', sortValue: (d) => d.donor_name, render: (d) => <span className="font-medium text-slate-900">{d.donor_name}</span> },
        { key: 'donation_type', header: 'Type', render: (d) => <Badge tone="primary">{DONATION_TYPES.find((t) => t.value === d.donation_type)?.label ?? d.donation_type}</Badge> },
        { key: 'donation_details', header: 'Details', render: (d) => <span className="line-clamp-2">{d.donation_details}</span> },
        { key: 'estimated_value', header: 'Value', align: 'right', render: (d) => (d.estimated_value ? formatCurrency(d.estimated_value) : '-') },
        { key: 'donation_date', header: 'Date', sortValue: (d) => d.donation_date, render: (d) => formatDate(d.donation_date) },
        { key: 'received_by', header: 'Received by', hideOnMobile: true },
      ]}
      fields={() => [
        { name: 'donor_name', label: 'Donor (person, trust, batch…)', required: true, maxLength: 255, wide: true },
        { name: 'donation_type', label: 'Type', type: 'select', required: true, options: DONATION_TYPES.map((t) => ({ value: t.value, label: t.label })) },
        { name: 'estimated_value', label: 'Estimated value (₹)', inputMode: 'decimal', validators: [decimal] },
        { name: 'donation_details', label: 'Details', type: 'textarea', required: true, wide: true },
        { name: 'received_by', label: 'Received by', required: true, maxLength: 255 },
        { name: 'contact_number', label: 'Donor contact', inputMode: 'tel' },
        { name: 'email', label: 'Donor e-mail', type: 'email' },
        { name: 'address', label: 'Address', type: 'textarea', wide: true },
        { name: 'remarks', label: 'Remarks', type: 'textarea', wide: true },
      ]}
      toValues={(d) => ({
        donor_name: d?.donor_name ?? '',
        donation_type: d?.donation_type ?? 'cash',
        estimated_value: d?.estimated_value ?? '',
        donation_details: d?.donation_details ?? '',
        received_by: d?.received_by ?? '',
        contact_number: d?.contact_number ?? '',
        email: d?.email ?? '',
        address: d?.address ?? '',
        remarks: d?.remarks ?? '',
      })}
      create={
        can('school/donation/create/')
          ? async (v) => {
              await officeApi.createDonation({ school: schoolId, ...toDonation(v) });
              all.reload();
            }
          : undefined
      }
      update={
        can('school/donation/update/')
          ? async (row, v) => {
              await officeApi.updateDonation({ id: row.id, school: schoolId, ...toDonation(v) });
              all.reload();
            }
          : undefined
      }
    />
  );
}

function toDonation(v: Record<string, string>) {
  const opt = (s: string) => s.trim() || null;
  return {
    donor_name: v.donor_name.trim(),
    donation_type: v.donation_type as Donation['donation_type'],
    estimated_value: opt(v.estimated_value),
    donation_details: v.donation_details.trim(),
    received_by: v.received_by.trim(),
    contact_number: opt(v.contact_number),
    email: opt(v.email),
    address: opt(v.address),
    remarks: opt(v.remarks),
  };
}
