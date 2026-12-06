import { useNavigate, useParams } from 'react-router';
import { teachersApi, type Teacher } from '@/api/teachers';
import { ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useSchoolMasterOptions } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { mediaUrl } from '@/utils/media';
import { TEACHER_NULLABLE, teacherSections, teacherToValues, type TeacherFormContext } from './teacherFields';
import { TeacherTabs } from './TeacherTabs';

/** Add or edit a teacher (admin). Login username + password are required on create. */
export function TeacherFormPage() {
  return <RequireSchool>{(schoolId) => <Loader schoolId={schoolId} />}</RequireSchool>;
}

function Loader({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const query = useAsync(async () => (id ? (await teachersApi.get(Number(id))).data : null), [id]);
  useDocumentTitle(id ? 'Edit teacher' : 'Add teacher');
  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  if (query.data && query.data.school !== schoolId) return <ErrorState message="This teacher belongs to another school." />;
  return <TeacherForm schoolId={schoolId} teacher={query.data} />;
}

function TeacherForm({ schoolId, teacher }: { schoolId: number; teacher: Teacher | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const masters = useSchoolMasterOptions(schoolId);
  const isNew = !teacher;
  const ctx: TeacherFormContext = { isNew, hasLogin: Boolean(teacher?.user), religion: masters.religion, caste: masters.caste, category: masters.category };
  if (masters.loading) return <PageLoader />;

  return (
    <>
      <PageHeader title={isNew ? 'Add teacher' : 'Edit teacher'} />
      <TeacherTabs />
      <SteppedForm
        sections={(values) => teacherSections(values, ctx)}
        initialValues={teacherToValues(teacher)}
        fileUrls={{ teacher_photo: mediaUrl(teacher?.teacher_photo), pan_card: mediaUrl(teacher?.pan_card) }}
        submitLabel={isNew ? 'Add teacher' : 'Save changes'}
        onCancel={() => navigate(-1)}
        onSubmit={async (values, files) => {
          const payload: Record<string, unknown> = { school: schoolId, ...files };
          for (const [k, v] of Object.entries(values)) {
            if ((k === 'username' || k === 'password') && !v) continue;
            if (TEACHER_NULLABLE.includes(k) && !v) continue;
            payload[k] = v;
          }
          if (isNew) {
            const res = await teachersApi.create(payload);
            toast.success('Teacher added', 'A reporting request was sent to the super admin.');
            navigate(res.data?.id ? `/teachers/${res.data.id}` : '/teachers', { replace: true });
          } else {
            await teachersApi.update({ ...payload, id: teacher.id });
            toast.success('Teacher updated');
            navigate(`/teachers/${teacher.id}`, { replace: true });
          }
        }}
      />
    </>
  );
}
