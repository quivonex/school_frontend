import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, Pencil, Plus } from 'lucide-react';
import { teacherName, teachersApi, type Teacher } from '@/api/teachers';
import type { Filters } from '@/api/schools';
import { Badge, Button, IconButton, PageHeader, Select } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, type Column } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { mediaUrl } from '@/utils/media';
import { Photo } from '@/pages/students/StudentTabs';
import { DESIGNATIONS, EMPLOYMENT_TYPES } from './teacherFields';
import { TeacherTabs } from './TeacherTabs';

const SEARCH_FIELDS = [
  { value: 'first_name__icontains', label: 'First name' },
  { value: 'last_name__icontains', label: 'Last name' },
  { value: 'mobile_number__icontains', label: 'Mobile' },
  { value: 'specialization__icontains', label: 'Specialization' },
];
const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export function TeachersPage() {
  useDocumentTitle('Teachers');
  return <RequireSchool>{(schoolId) => <TeacherList schoolId={schoolId} />}</RequireSchool>;
}

/** teacher_profile/Teacher/filter/ with server filters and pagination. */
function TeacherList({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [searchField, setSearchField] = useState('first_name__icontains');
  const [search, setSearch] = useState('');
  const [designation, setDesignation] = useState('');
  const [employment, setEmployment] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const filters: Filters = { school: schoolId };
  if (search.trim()) filters[searchField] = search.trim();
  if (designation) filters.designation = designation;
  if (employment) filters.employment_type = employment;
  if (status) filters.is_active = status === 'active';

  const { data, loading, error, reload } = useAsync(
    () => teachersApi.filter(filters, { page, page_size: pageSize }),
    [schoolId, searchField, search, designation, employment, status, page, pageSize],
  );
  const on = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const columns: Column<Teacher>[] = [
    {
      key: 'name',
      header: 'Teacher',
      sortValue: (t) => teacherName(t),
      render: (t) => (
        <div className="flex min-w-0 items-center gap-3">
          <Photo src={mediaUrl(t.teacher_photo)} name={teacherName(t)} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{teacherName(t)}</p>
            <p className="truncate text-xs text-slate-500">{String(t.specialization || t.highest_qualification || '')}</p>
          </div>
        </div>
      ),
    },
    { key: 'designation', header: 'Designation', sortValue: (t) => t.designation, render: (t) => (
      <span>
        {t.designation}
        {t.role === 'Principal' && <Badge tone="primary" className="ml-1.5">Principal</Badge>}
      </span>
    ) },
    { key: 'employment_type', header: 'Type', hideOnMobile: true },
    { key: 'mobile_number', header: 'Mobile', hideOnMobile: true },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (
        <span className="flex flex-wrap gap-1">
          <Badge tone={t.is_active ? 'success' : 'neutral'}>{t.is_active ? 'Active' : 'Inactive'}</Badge>
          {!t.user && <Badge tone="warning">No login</Badge>}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Teachers"
        description="Teacher profiles of the school."
        actions={
          can('teacher_profile/teacher_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/teachers/new')}>
              Add teacher
            </Button>
          )
        }
      />
      <TeacherTabs />
      <TableCard
        toolbar={
          <>
            <div className="flex w-full gap-2 sm:w-auto">
              <Select className="w-36" value={searchField} onChange={(e) => on(setSearchField)(e.target.value)} options={SEARCH_FIELDS} aria-label="Search in" />
              <SearchInput value={search} onChange={on(setSearch)} placeholder="Search teachers" className="min-w-0 flex-1 sm:w-56" />
            </div>
            <Select className="sm:w-44" value={designation} onChange={(e) => on(setDesignation)(e.target.value)} options={opts(DESIGNATIONS)} placeholder="Any designation" aria-label="Designation" />
            <Select className="sm:w-32" value={employment} onChange={(e) => on(setEmployment)(e.target.value)} options={opts(EMPLOYMENT_TYPES)} placeholder="Any type" aria-label="Employment type" />
            <Select
              className="sm:w-32"
              value={status}
              onChange={(e) => on(setStatus)(e.target.value)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              placeholder="Any status"
              aria-label="Status"
            />
          </>
        }
        footer={
          <Pagination
            meta={data?.pagination ?? null}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            disabled={loading}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={data?.data ?? []}
          rowKey={(t) => t.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No teachers found"
          onRowClick={(t) => navigate(`/teachers/${t.id}`)}
          actions={(t) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/teachers/${t.id}`)} />
              {can('teacher_profile/teacher_update/') && (
                <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => navigate(`/teachers/${t.id}/edit`)} />
              )}
            </>
          )}
        />
      </TableCard>
    </>
  );
}
