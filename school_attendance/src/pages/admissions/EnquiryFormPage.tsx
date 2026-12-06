import { useNavigate, useParams } from 'react-router';
import { admissionsApi, type Brochure } from '@/api/admissions';
import { ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useClassrooms, useSchoolMasterOptions } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { mediaUrl } from '@/utils/media';
import { AdmissionTabs } from './AdmissionTabs';
import { BROCHURE_FILES, brochureSections, brochureToValues, optionalTextKeys, toPayload } from './admissionFields';

/** Staff: add an enquiry taken at the office (same public create endpoint) or edit one. */
export function EnquiryFormPage() {
  return <RequireSchool>{(schoolId) => <Loader schoolId={schoolId} />}</RequireSchool>;
}

function Loader({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const query = useAsync(async () => (id ? (await admissionsApi.getBrochure(Number(id))).data : null), [id]);
  useDocumentTitle(id ? 'Edit enquiry' : 'New enquiry');
  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  return <EnquiryForm schoolId={schoolId} brochure={query.data} />;
}

function EnquiryForm({ schoolId, brochure }: { schoolId: number; brochure: Brochure | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const masters = useSchoolMasterOptions(schoolId);
  const classrooms = useClassrooms(schoolId);
  const isNew = !brochure;
  const ctx = {
    isNew,
    religion: masters.religion(brochure ? String(brochure.religion ?? '') : undefined),
    caste: masters.caste(brochure ? String(brochure.caste ?? '') : undefined),
    category: masters.category(brochure ? String(brochure.category ?? '') : undefined),
    standardOptions: classrooms.standardOptions(),
  };
  if (masters.loading || classrooms.loading) return <PageLoader />;

  const fileUrls = Object.fromEntries(BROCHURE_FILES.map((k) => [k, mediaUrl(brochure?.[k])]));

  return (
    <>
      <PageHeader
        title={isNew ? 'New enquiry' : `Edit ${brochure.brochure_id}`}
        description={isNew ? 'For parents who apply at the school office. Parents can also use the public enquiry page.' : undefined}
      />
      <AdmissionTabs />
      <SteppedForm
        sections={() => brochureSections(ctx)}
        initialValues={brochureToValues(brochure)}
        fileUrls={fileUrls}
        submitLabel={isNew ? 'Submit enquiry' : 'Save changes'}
        onCancel={() => navigate(-1)}
        onSubmit={async (values, files) => {
          if (isNew) {
            const res = await admissionsApi.createBrochure({ ...toPayload(values, files), school_id: schoolId });
            const created = res.data?.[0];
            toast.success('Enquiry submitted', created ? `Application ID ${created.brochure_id}` : undefined);
            navigate(created?.brochure_details?.id ? `/admissions/enquiries/${created.brochure_details.id}` : '/admissions/enquiries', { replace: true });
          } else {
            await admissionsApi.updateBrochure({ ...toPayload(values, files, optionalTextKeys(brochureSections(ctx))), id: brochure.id });
            toast.success('Enquiry updated');
            navigate(`/admissions/enquiries/${brochure.id}`, { replace: true });
          }
        }}
      />
    </>
  );
}
