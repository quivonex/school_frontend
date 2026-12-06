import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowRightLeft, Building2, Eye, Pencil, Plus } from 'lucide-react';
import { SCHOOL_TYPES, schoolsApi, type Filters, type School } from '@/api/schools';
import { Badge, Button, Combobox, IconButton, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, type Column } from '@/components/data';
import { useAuth, usePermissions } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useGeography } from '@/hooks/useGeography';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * School list (super admin): server-side filters (school/school_filter/ Django lookups) and
 * server-side pagination (page / page_size). A school admin is sent to their own school.
 */
export function SchoolsPage() {
  useDocumentTitle('Schools');
  const { user } = useAuth();
  if (user?.role !== 'SUPERADMIN') {
    return user?.school ? <Navigate to={`/platform/schools/${user.school}`} replace /> : <Navigate to="/403" replace />;
  }
  return <SchoolList />;
}

function SchoolList() {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const { schoolId, setSchoolId, reloadSchools } = useSchool();
  const geo = useGeography(false);
  const [search, setSearch] = useState('');
  const [state, setState] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filters: Filters = {};
  if (search.trim()) filters.school_name__icontains = search.trim();
  if (state) filters.state = Number(state);
  if (type) filters.school_type = type;
  if (status) filters.is_active = status === 'active';

  const { data, loading, error, reload } = useAsync(
    () => schoolsApi.filterSchools(filters, { page, page_size: pageSize }),
    [search, state, type, status, page, pageSize],
  );

  const resetPage = <T,>(setter: (v: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  const columns: Column<School>[] = [
    {
      key: 'school_name',
      header: 'School',
      sortValue: (s) => s.school_name,
      render: (s) => (
        <div className="flex min-w-0 items-center gap-3">
          {s.school_logo ? (
            <img src={s.school_logo} alt="" className="h-8 w-8 shrink-0 rounded-md border border-slate-200 object-contain" />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-600">
              <Building2 className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{s.school_name}</p>
            <p className="truncate text-xs text-slate-500">Reg. {s.register_number}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (s) => [geo.talukaName(s.taluka), geo.districtName(s.district), geo.stateName(s.state)].filter(Boolean).join(', ') || '-',
    },
    { key: 'school_type', header: 'Type', hideOnMobile: true },
    { key: 'principle_name', header: 'Principal', hideOnMobile: true, sortValue: (s) => s.principle_name },
    {
      key: 'is_active',
      header: 'Status',
      render: (s) => (
        <span className="flex flex-wrap gap-1">
          <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Inactive'}</Badge>
          {s.id === schoolId && <Badge tone="primary">Selected</Badge>}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Schools"
        description="Every school on the platform."
        actions={
          can('school/school_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/platform/schools/new')}>
              New school
            </Button>
          )
        }
      />
      <TableCard
        toolbar={
          <>
            <SearchInput value={search} onChange={resetPage(setSearch)} placeholder="Search by school name" className="w-full sm:w-64" />
            <Combobox
              className="w-full sm:w-48"
              value={state}
              onChange={resetPage(setState)}
              options={geo.stateOptions}
              placeholder="All states"
              loading={geo.loading}
            />
            <Select
              className="sm:w-44"
              value={type}
              onChange={(e) => resetPage(setType)(e.target.value)}
              options={SCHOOL_TYPES.map((t) => ({ value: t, label: t }))}
              placeholder="All types"
              aria-label="School type"
            />
            <Select
              className="sm:w-36"
              value={status}
              onChange={(e) => resetPage(setStatus)(e.target.value)}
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
          rowKey={(s) => s.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No schools found"
          emptyDescription={search || state || type || status ? 'Try other filters.' : 'Create the first school.'}
          onRowClick={(s) => navigate(`/platform/schools/${s.id}`)}
          actions={(s) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/platform/schools/${s.id}`)} />
              {can('school/school_update/') && (
                <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => navigate(`/platform/schools/${s.id}/edit`)} />
              )}
              <IconButton
                label="Work on this school"
                tone="primary"
                disabled={s.id === schoolId}
                icon={<ArrowRightLeft className="h-4 w-4" />}
                onClick={() => {
                  setSchoolId(s.id);
                  reloadSchools();
                  toast.success('School selected', `School screens now show ${s.school_name}.`);
                }}
              />
            </>
          )}
        />
      </TableCard>
    </>
  );
}
