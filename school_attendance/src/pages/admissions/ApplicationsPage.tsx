import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, Pencil, Plus } from 'lucide-react';
import { ADMISSION_TYPES, admissionsApi, type AdmissionForm } from '@/api/admissions';
import { Badge, Button, Combobox, IconButton, PageHeader, Select } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { AdmissionTabs } from './AdmissionTabs';
import { fullName } from './labels';

export function ApplicationsPage() {
  useDocumentTitle('Admission forms');
  return <RequireSchool>{(schoolId) => <Applications schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Admission forms of the school (admission_retrieve_All returns the full list; search, filters and
 * paging run in the browser). Admission forms have no status on the backend.
 */
function Applications({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { data, loading, error, reload } = useAsync(
    async () => (await admissionsApi.forms(schoolId)).slice().sort((a, b) => String(b.date_of_application).localeCompare(String(a.date_of_application)) || b.id - a.id),
    [schoolId],
  );
  const [year, setYear] = useState('');
  const [klass, setKlass] = useState('');
  const [type, setType] = useState('');
  const filtered = useMemo(
    () => (data ?? []).filter((f) => (!year || f.academic_year === year) && (!klass || f.class_for_admission === klass) && (!type || f.admission_type === type)),
    [data, year, klass, type],
  );
  const table = useClientTable<AdmissionForm>(filtered, (f) => `${fullName(f)} ${f.parent_full_name} ${f.parent_mobile} ${f.id}`, 25);
  const options = (key: 'academic_year' | 'class_for_admission') =>
    Array.from(new Set((data ?? []).map((f) => f[key]).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
      .map((v) => ({ value: v, label: v }));

  return (
    <>
      <PageHeader
        title="Admission forms"
        description="Full admission forms submitted by parents (public page) or the office."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/admissions/applications/new')}>
            New admission form
          </Button>
        }
      />
      <AdmissionTabs />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search name, parent, mobile or form no." className="w-full sm:w-72" />
            <Combobox className="w-full sm:w-36" value={year} onChange={setYear} options={options('academic_year')} placeholder="All years" clearable />
            <Combobox className="w-[calc(50%-0.25rem)] sm:w-32" value={klass} onChange={setKlass} options={options('class_for_admission')} placeholder="Class" clearable />
            <Select
              className="w-[calc(50%-0.25rem)] sm:w-44"
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={ADMISSION_TYPES.map((t) => ({ value: t, label: t }))}
              placeholder="Any type"
              aria-label="Admission type"
            />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={[
            {
              key: 'name',
              header: 'Student',
              sortValue: (f) => fullName(f),
              render: (f) => (
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{fullName(f)}</p>
                  <p className="text-xs text-slate-500">Form #{f.id}</p>
                </div>
              ),
            },
            { key: 'class_for_admission', header: 'Class', sortValue: (f) => f.class_for_admission },
            { key: 'academic_year', header: 'Year', hideOnMobile: true },
            { key: 'admission_type', header: 'Type', render: (f) => <Badge tone={f.admission_type === 'RTE' ? 'info' : 'neutral'}>{f.admission_type || '-'}</Badge> },
            {
              key: 'parent',
              header: 'Parent',
              hideOnMobile: true,
              render: (f) => (
                <div className="min-w-0">
                  <p className="truncate">{f.parent_full_name}</p>
                  <p className="text-xs text-slate-500">{f.parent_mobile}</p>
                </div>
              ),
            },
            { key: 'date_of_application', header: 'Applied', render: (f) => formatDate(f.date_of_application), sortValue: (f) => f.date_of_application, hideOnMobile: true },
          ]}
          rows={table.pageRows}
          rowKey={(f) => f.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No admission forms"
          onRowClick={(f) => navigate(`/admissions/applications/${f.id}`)}
          actions={(f) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/admissions/applications/${f.id}`)} />
              {can('student_addmission/admission_update/') && (
                <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => navigate(`/admissions/applications/${f.id}/edit`)} />
              )}
            </>
          )}
        />
      </TableCard>
    </>
  );
}
