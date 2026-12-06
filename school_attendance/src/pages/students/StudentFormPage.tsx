import { useNavigate, useParams } from 'react-router';
import { studentsApi, type Student } from '@/api/students';
import { ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useGeography } from '@/hooks/useGeography';
import { useAcademicYears, useClassrooms, useSchoolMasterOptions } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CREATE_FIELDS, studentSections, studentToValues, type StudentFormContext } from './studentFields';

/** Add or edit a student (admin). Five steps; files and login on the last step. */
export function StudentFormPage() {
  return <RequireSchool>{(schoolId) => <StudentFormLoader schoolId={schoolId} />}</RequireSchool>;
}

function StudentFormLoader({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const query = useAsync(async () => (id ? (await studentsApi.get(Number(id), schoolId)).data : null), [id, schoolId]);
  useDocumentTitle(id ? 'Edit student' : 'Add student');
  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  return <StudentForm schoolId={schoolId} student={query.data} />;
}

function StudentForm({ schoolId, student }: { schoolId: number; student: Student | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const classrooms = useClassrooms(schoolId);
  const years = useAcademicYears(schoolId);
  const masters = useSchoolMasterOptions(schoolId);
  const geo = useGeography(true);
  const isNew = !student;

  const yearOptions = classrooms.yearOptions.length ? classrooms.yearOptions : years.options;
  const ctx: StudentFormContext = {
    isNew,
    hasLogin: Boolean(student?.user),
    yearOptions,
    standardOptions: (year) => classrooms.standardOptions(year),
    divisionOptions: (standard, year) => classrooms.divisionOptions(standard, year),
    stateOptions: geo.states.map((s) => ({ value: s.state_name, label: s.state_name })),
    religion: masters.religion,
    caste: masters.caste,
    category: masters.category,
  };

  if (classrooms.loading || years.loading) return <PageLoader />;

  const submit = async (values: Record<string, string>, files: Record<string, File>) => {
    const sections = studentSections(values, () => undefined, ctx);
    const formKeys = sections.flatMap((s) => s.fields.filter((f) => f.type !== 'file').map((f) => f.name));

    if (isNew) {
      // 1) create with the fields the create view reads (it ignores the others)
      const createPayload: Record<string, unknown> = { school: schoolId, ...files };
      for (const key of CREATE_FIELDS) if (values[key]) createPayload[key] = values[key];
      const created = await studentsApi.create(createPayload);
      // 2) save the remaining fields (register no., APAAR, PEN...) with the update endpoint
      const extra: Record<string, unknown> = {};
      for (const key of formKeys) if (!CREATE_FIELDS.includes(key) && values[key]) extra[key] = values[key];
      if (Object.keys(extra).length) {
        await studentsApi.update({
          id: created.data.id,
          school: schoolId,
          standard: values.standard,
          division: values.division,
          academic_year: values.academic_year,
          ...extra,
        });
      }
      toast.success('Student added', `${values.first_name} ${values.last_name}`);
      navigate(`/students/${created.data.id}`, { replace: true });
      return;
    }

    const payload: Record<string, unknown> = { id: student.id, school: schoolId, ...files };
    for (const key of formKeys) {
      if (key === 'username' || key === 'password') continue;
      payload[key] = values[key] ?? '';
    }
    // A login is created only when both username and password are given.
    if (!student.user && values.username && values.password) {
      payload.username = values.username;
      payload.password = values.password;
    }
    await studentsApi.update(payload);
    toast.success('Student updated');
    navigate(`/students/${student.id}`, { replace: true });
  };

  return (
    <>
      <PageHeader
        title={isNew ? 'Add student' : `Edit ${[student.first_name, student.last_name].join(' ')}`}
        description={isNew ? 'The class must exist for the chosen academic year, standard and division.' : `Student ID ${student.id}`}
      />
      <SteppedForm
        sections={(values, setValue) => studentSections(values, setValue, ctx)}
        initialValues={studentToValues(student, years.current)}
        fileUrls={{
          student_photo: student?.student_photo as string | null,
          birth_certificate: student?.birth_certificate as string | null,
          medical_certificate: student?.medical_certificate as string | null,
        }}
        submitLabel={isNew ? 'Add student' : 'Save changes'}
        onSubmit={submit}
        onCancel={() => navigate(-1)}
      />
    </>
  );
}
