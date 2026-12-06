import { useNavigate, useParams } from 'react-router';
import { admissionsApi, type AdmissionForm } from '@/api/admissions';
import { ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAcademicYears, useClassrooms, useSchoolMasterOptions } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { AdmissionTabs } from './AdmissionTabs';
import { admissionFileUrls, admissionSections, admissionToValues, optionalTextKeys, toPayload } from './admissionFields';

/** Staff: new admission form (office) or edit an existing one (admin). */
export function ApplicationFormPage() {
  return <RequireSchool>{(schoolId) => <Loader schoolId={schoolId} />}</RequireSchool>;
}

function Loader({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const query = useAsync(async () => (id ? admissionsApi.getForm(Number(id)) : null), [id]);
  useDocumentTitle(id ? 'Edit admission form' : 'New admission form');
  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  return <ApplicationForm schoolId={schoolId} form={query.data ?? null} />;
}

function ApplicationForm({ schoolId, form }: { schoolId: number; form: AdmissionForm | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const masters = useSchoolMasterOptions(schoolId);
  const classrooms = useClassrooms(schoolId);
  const years = useAcademicYears(schoolId);
  const isNew = !form;
  if (masters.loading || classrooms.loading || years.loading) return <PageLoader />;

  return (
    <>
      <PageHeader title={isNew ? 'New admission form' : `Edit admission form #${form.id}`} />
      <AdmissionTabs />
      <SteppedForm
        sections={(values, setValue) =>
          admissionSections(values, setValue, {
            isNew,
            religion: masters.religion(values.religion),
            caste: masters.caste(values.caste),
            category: masters.category(values.category),
            yearOptions: years.options,
            standardOptions: classrooms.standardOptions(),
          })
        }
        initialValues={isNew ? { ...admissionToValues(null), academic_year: years.current } : admissionToValues(form)}
        fileUrls={admissionFileUrls(form)}
        submitLabel={isNew ? 'Submit form' : 'Save changes'}
        onCancel={() => navigate(-1)}
        onSubmit={async (values, files) => {
          if (isNew) {
            const res = await admissionsApi.createForm({ ...toPayload(values, files), school: schoolId });
            const id = res.data?.[0]?.form_id;
            toast.success('Admission form saved', id ? `Form #${id}` : undefined);
            navigate(id ? `/admissions/applications/${id}` : '/admissions/applications', { replace: true });
          } else {
            const keep = optionalTextKeys(admissionSections(values, () => undefined, { isNew: false }), ['rte_number']);
            await admissionsApi.updateForm({ ...toPayload(values, files, keep), id: form.id, school: schoolId });
            toast.success('Admission form updated');
            navigate(`/admissions/applications/${form.id}`, { replace: true });
          }
        }}
      />
    </>
  );
}
