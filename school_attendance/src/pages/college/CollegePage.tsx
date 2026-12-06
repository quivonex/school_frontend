import { Building2, CircleCheck } from 'lucide-react';
import { collegeApi, type Department } from '@/api/college';
import { Alert, Badge } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { SummaryCards } from '../attendance/AttendanceBits';

export function CollegePage() {
  useDocumentTitle('College');
  return <RequireSchool>{(schoolId) => <College schoolId={schoolId} />}</RequireSchool>;
}

/**
 * The college app has departments only. Departments are created by the super admin and listed
 * for staff; editing is not possible because the backend's update view fails (see BATCH_FE_6.md).
 */
function College({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const all = useAsync(() => collegeApi.departments(schoolId), [schoolId]);
  const list = all.data ?? [];
  return (
    <CrudPage<Department>
      title="College"
      description="Departments of the college."
      noun="department"
      deps={[schoolId]}
      load={() => collegeApi.departments(schoolId)}
      rowKey={(d) => d.id}
      sort={(a, b) => a.name.localeCompare(b.name)}
      searchText={(d) => `${d.name} ${d.code} ${d.description ?? ''}`}
      intro={
        <>
          <SummaryCards
            items={[
              { label: 'Departments', value: list.length, icon: <Building2 className="h-5 w-5" /> },
              { label: 'Active', value: list.filter((d) => d.is_active).length, tone: 'emerald', icon: <CircleCheck className="h-5 w-5" /> },
            ]}
          />
          <Alert tone="info" className="mb-4">
            The backend's college module has departments only. Courses, semesters, faculty, college students, timetable, attendance, exams, results and fees have no
            college endpoints yet, and departments cannot be edited (the update endpoint fails on the server).
          </Alert>
        </>
      }
      columns={[
        { key: 'name', header: 'Department', sortValue: (d) => d.name, render: (d) => <span className="font-medium text-slate-900">{d.name}</span> },
        { key: 'code', header: 'Code', render: (d) => <Badge tone="primary">{d.code}</Badge> },
        { key: 'description', header: 'Description', hideOnMobile: true },
        { key: 'is_active', header: 'Status', render: (d) => (d.is_active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
        { key: 'created_at', header: 'Created', hideOnMobile: true, render: (d) => formatDate(d.created_at) },
      ]}
      fields={() => [
        { name: 'name', label: 'Department name', required: true, maxLength: 100, hint: 'Must be unique across all schools.' },
        { name: 'code', label: 'Code', required: true, maxLength: 10, upper: true, hint: 'Must be unique across all schools.' },
        { name: 'description', label: 'Description', type: 'textarea', wide: true },
      ]}
      toValues={(d) => ({ name: d?.name ?? '', code: d?.code ?? '', description: d?.description ?? '' })}
      create={
        can('college/Department/save/')
          ? async (v) => {
              await collegeApi.createDepartment({ school: schoolId, name: v.name.trim(), code: v.code.trim().toUpperCase(), ...(v.description.trim() ? { description: v.description.trim() } : {}) });
              all.reload();
            }
          : undefined
      }
    />
  );
}
