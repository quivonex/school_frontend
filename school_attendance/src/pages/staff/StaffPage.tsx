import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, Pencil, Plus } from 'lucide-react';
import { STAFF_ROLES, staffApi, type StaffMember } from '@/api/staff';
import { Badge, Button, IconButton, PageHeader, Select } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { mediaUrl } from '@/utils/media';
import { Photo } from '@/pages/students/StudentTabs';
import { EMPLOYMENT_TYPES } from '@/pages/teachers/teacherFields';
import { staffName } from './staffFields';

export function StaffPage() {
  useDocumentTitle('Staff');
  return <RequireSchool>{(schoolId) => <StaffList schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Non-teaching staff. The list endpoint takes no filters, so search and filters run in the
 * browser (the list is limited to the selected school). There is no delete endpoint.
 */
function StaffList({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { data, loading, error, reload } = useAsync(() => staffApi.list(schoolId), [schoolId]);
  const [role, setRole] = useState('');
  const [employment, setEmployment] = useState('');
  const [status, setStatus] = useState('active');
  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (s) => (!role || s.role === role) && (!employment || s.employment_type === employment) && (!status || s.is_active === (status === 'active')),
      ),
    [data, role, employment, status],
  );
  const table = useClientTable<StaffMember>(filtered, (s) => `${staffName(s)} ${s.designation} ${s.mobile_number}`, 25);

  return (
    <>
      <PageHeader
        title="Staff"
        description="Non-teaching staff of the school."
        actions={
          can('staff/staff/create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/staff/new')}>
              Add staff
            </Button>
          )
        }
      />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search name, designation or mobile" className="w-full sm:w-72" />
            <Select className="sm:w-40" value={role} onChange={(e) => setRole(e.target.value)} options={STAFF_ROLES.map((r) => ({ value: r, label: r }))} placeholder="Any role" aria-label="Role" />
            <Select className="sm:w-32" value={employment} onChange={(e) => setEmployment(e.target.value)} options={EMPLOYMENT_TYPES.map((r) => ({ value: r, label: r }))} placeholder="Any type" aria-label="Employment type" />
            <Select
              className="sm:w-32"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              placeholder="Any status"
              aria-label="Status"
            />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={[
            {
              key: 'name',
              header: 'Name',
              sortValue: (s) => staffName(s),
              render: (s) => (
                <div className="flex min-w-0 items-center gap-3">
                  <Photo src={mediaUrl(s.staff_photo)} name={staffName(s)} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{staffName(s)}</p>
                    <p className="truncate text-xs text-slate-500">{s.designation}</p>
                  </div>
                </div>
              ),
            },
            { key: 'role', header: 'Role', sortValue: (s) => s.role },
            { key: 'employment_type', header: 'Type', hideOnMobile: true },
            { key: 'mobile_number', header: 'Mobile', hideOnMobile: true },
            {
              key: 'status',
              header: 'Status',
              render: (s) => (
                <span className="flex flex-wrap gap-1">
                  <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Inactive'}</Badge>
                  {!s.user && <Badge tone="warning">No login</Badge>}
                </span>
              ),
            },
          ]}
          rows={table.pageRows}
          rowKey={(s) => s.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No staff found"
          onRowClick={(s) => navigate(`/staff/${s.id}`)}
          actions={(s) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/staff/${s.id}`)} />
              {can('staff/staff/update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => navigate(`/staff/${s.id}/edit`)} />}
            </>
          )}
        />
      </TableCard>
    </>
  );
}
