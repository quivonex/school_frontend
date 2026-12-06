import { useNavigate, useParams } from 'react-router';
import { staffApi, type StaffMember } from '@/api/staff';
import { ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useSchoolMasterOptions } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { mediaUrl } from '@/utils/media';
import { STAFF_FILES, STAFF_NULLABLE, staffSections, staffToValues, type StaffFormContext } from './staffFields';

/** Add or edit a staff member (admin). Login username + password are required on create. */
export function StaffFormPage() {
  return <RequireSchool>{(schoolId) => <Loader schoolId={schoolId} />}</RequireSchool>;
}

function Loader({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const query = useAsync(async () => (id ? (await staffApi.get(Number(id))).data : null), [id]);
  useDocumentTitle(id ? 'Edit staff' : 'Add staff');
  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  if (query.data && query.data.school !== schoolId) return <ErrorState message="This staff member belongs to another school." />;
  return <StaffForm schoolId={schoolId} member={query.data} />;
}

function StaffForm({ schoolId, member }: { schoolId: number; member: StaffMember | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const masters = useSchoolMasterOptions(schoolId);
  const isNew = !member;
  const ctx: StaffFormContext = { isNew, hasLogin: Boolean(member?.user), religion: masters.religion, caste: masters.caste, category: masters.category };
  if (masters.loading) return <PageLoader />;

  return (
    <>
      <PageHeader title={isNew ? 'Add staff member' : 'Edit staff member'} />
      <SteppedForm
        sections={(values) => staffSections(values, ctx)}
        initialValues={staffToValues(member)}
        fileUrls={Object.fromEntries(STAFF_FILES.map((k) => [k, mediaUrl(member?.[k])]))}
        submitLabel={isNew ? 'Add staff member' : 'Save changes'}
        onCancel={() => navigate(-1)}
        onSubmit={async (values, files) => {
          const payload: Record<string, unknown> = { school: schoolId, ...files };
          for (const [k, v] of Object.entries(values)) {
            if ((k === 'username' || k === 'password') && !v) continue;
            if (STAFF_NULLABLE.includes(k) && !v) continue;
            payload[k] = v;
          }
          if (isNew) {
            const res = await staffApi.create(payload);
            toast.success('Staff member added');
            navigate(res.data?.id ? `/staff/${res.data.id}` : '/staff', { replace: true });
          } else {
            await staffApi.update({ ...payload, id: member.id });
            toast.success('Staff member updated');
            navigate(`/staff/${member.id}`, { replace: true });
          }
        }}
      />
    </>
  );
}
