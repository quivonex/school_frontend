import { admissionsApi, type BrochureFee } from '@/api/admissions';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useClassrooms } from '@/hooks/useSchoolData';
import { formatCurrency } from '@/utils/format';
import { decimal } from '@/utils/validators';
import { AdmissionTabs } from './AdmissionTabs';

export function BrochureFeesPage() {
  return <RequireSchool>{(schoolId) => <Fees schoolId={schoolId} />}</RequireSchool>;
}

/** One brochure fee per standard; shown to parents on the public enquiry page. No delete endpoint. */
function Fees({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const classrooms = useClassrooms(schoolId);
  return (
    <CrudPage<BrochureFee>
      title="Brochure fees"
      noun="brochure fee"
      description="The fee parents pay with an enquiry, per standard."
      intro={<AdmissionTabs />}
      load={() => admissionsApi.fees(schoolId)}
      deps={[schoolId]}
      rowKey={(r) => r.id}
      sort={(a, b) => a.standard.localeCompare(b.standard, 'en', { numeric: true })}
      searchText={(r) => r.standard}
      columns={[
        { key: 'standard', header: 'Standard', sortValue: (r) => r.standard },
        { key: 'fee', header: 'Fee', render: (r) => formatCurrency(r.fee), sortValue: (r) => Number(r.fee), align: 'right' },
      ]}
      fields={() => [
        {
          name: 'standard',
          label: 'Standard',
          type: classrooms.standardOptions().length ? 'combobox' : 'text',
          required: true,
          options: classrooms.standardOptions(),
        },
        { name: 'fee', label: 'Fee (₹)', required: true, inputMode: 'decimal', validators: [decimal] },
      ]}
      formSize="md"
      toValues={(r) => ({ standard: r?.standard ?? '', fee: r?.fee ?? '' })}
      create={can('school_brochure/broucherFee_create/') ? (v) => admissionsApi.createFee({ school: schoolId, standard: v.standard, fee: v.fee }) : undefined}
      update={can('school_brochure/broucherFee_update') ? (r, v) => admissionsApi.updateFee({ id: r.id, school: schoolId, standard: v.standard, fee: v.fee }) : undefined}
    />
  );
}
