import { useParams, useNavigate } from 'react-router';
import { Users } from 'lucide-react';
import { classroomsApi } from '@/api/classrooms';
import { studentName, studentsApi } from '@/api/students';
import { Badge, Card, CardBody, CardHeader, ErrorState, PageHeader, PageLoader, StatCard } from '@/components/ui';
import { DataTable } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePermissions } from '@/auth/useAuth';

export function ClassroomDetailPage() {
  return <RequireSchool>{(schoolId) => <ClassroomDetail schoolId={schoolId} />}</RequireSchool>;
}

/** One classroom: class teacher, capacity vs enrolled students, and the student list by roll number. */
function ClassroomDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const room = useAsync(() => classroomsApi.get(Number(id)), [id]);
  const c = room.data;
  const teachers = useTeacherNames(schoolId);
  const students = useAsync(
    async () => (c ? (await studentsApi.byClass(schoolId, c.standard, c.division, c.academic_year)).filter((s) => s.classroom === c.id) : []),
    [c?.id, schoolId],
  );
  useDocumentTitle(c ? `Class ${c.standard} - ${c.division}` : 'Classroom');

  if (room.loading) return <PageLoader />;
  if (room.error || !c) return <ErrorState message={room.error ?? 'Classroom not found.'} onRetry={room.reload} />;
  if (c.school !== null && c.school !== schoolId) return <ErrorState message="This classroom belongs to another school." />;

  const rows = (students.data ?? []).slice().sort((a, b) => String(a.roll_number).localeCompare(String(b.roll_number), 'en', { numeric: true }));
  const active = rows.filter((s) => s.is_active).length;

  return (
    <>
      <PageHeader title={`Class ${c.standard} - ${c.division}`} description={c.academic_year} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Enrolled (active)" value={students.loading ? '…' : active} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Capacity" tone="sky" value={c.total_students} icon={<Users className="h-5 w-5" />} hint={!students.loading && active > c.total_students ? 'Over capacity' : undefined} />
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-slate-500">Class teacher</p>
            <p className="mt-1 text-base font-semibold text-slate-900">{c.class_teacher_name || teachers.name(c.class_teacher) || <Badge tone="warning">Not assigned</Badge>}</p>
          </CardBody>
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title="Students" description="Roll numbers are generated from Students → Roll numbers." />
        <DataTable
          columns={[
            { key: 'roll_number', header: 'Roll', sortValue: (s) => s.roll_number },
            { key: 'name', header: 'Student', render: (s) => studentName(s), sortValue: (s) => studentName(s) },
            { key: 'gender', header: 'Gender', hideOnMobile: true },
            { key: 'parent_mobile', header: 'Parent mobile', hideOnMobile: true },
            { key: 'is_active', header: 'Status', render: (s) => <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Left'}</Badge> },
          ]}
          rows={rows}
          rowKey={(s) => s.id}
          loading={students.loading}
          error={students.error}
          onRetry={students.reload}
          emptyTitle="No students in this class"
          onRowClick={can('student_prof/student_retrieve/') ? (s) => navigate(`/students/${s.id}`) : undefined}
        />
      </Card>
    </>
  );
}
