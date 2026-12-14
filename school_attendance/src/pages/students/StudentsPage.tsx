import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, ListOrdered, Pencil, Plus } from 'lucide-react';
import { ROLL_NUMBER_TYPES, studentName, studentsApi, type Student } from '@/api/students';
import type { Filters } from '@/api/schools';
import { Badge, Button, Combobox, IconButton, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { GENDERS, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Photo, StudentTabs } from './StudentTabs';

const SEARCH_FIELDS = [
  { value: 'first_name__icontains', label: 'First name' },
  { value: 'last_name__icontains', label: 'Last name' },
  { value: 'roll_number', label: 'Roll number' },
  { value: 'register_no__icontains', label: 'Register no.' },
  { value: 'parent_mobile__icontains', label: 'Parent mobile' },
];

export function StudentsPage() {
  useDocumentTitle('Students');
  return <RequireSchool>{(schoolId) => <StudentList schoolId={schoolId} />}</RequireSchool>;
}

/** student_prof/student_filter/ with server filters and pagination. */
function StudentList({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const classrooms = useClassrooms(schoolId);
  const [searchField, setSearchField] = useState('first_name__icontains');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [standard, setStandard] = useState('');
  const [division, setDivision] = useState('');
  const [gender, setGender] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [rollDialog, setRollDialog] = useState(false);

  const filters: Filters = { school: schoolId };
  if (search.trim()) filters[searchField] = search.trim();
  if (year) filters['classroom__academic_year'] = year;
  if (standard) filters['classroom__standard'] = standard;
  if (division) filters['classroom__division'] = division;
  if (gender) filters.gender = gender;
  if (status) filters.is_active = status === 'active';

  const { data, loading, error, reload } = useAsync(
    () => studentsApi.filter(filters, { page, page_size: pageSize }),
    [schoolId, searchField, search, year, standard, division, gender, status, page, pageSize],
  );
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const columns: Column<Student>[] = [
    {
      key: 'name',
      header: 'Student',
      sortValue: (s) => studentName(s),
      render: (s) => (
        <div className="flex min-w-0 items-center gap-3">
          <Photo src={s.student_photo} name={studentName(s)} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{studentName(s)}</p>
            <p className="truncate text-xs text-slate-500">
              {s.register_no ? `Reg. ${String(s.register_no)} · ` : ''}ID {s.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      sortValue: (s) => `${s.standard}-${s.division}-${s.roll_number}`,
      render: (s) => (
        <span>
          {s.standard} - {s.division}
          {s.roll_number && <span className="ml-1.5 text-xs text-slate-500">Roll {s.roll_number}</span>}
        </span>
      ),
    },
    { key: 'academic_year', header: 'Year', hideOnMobile: true },
    {
      key: 'parent',
      header: 'Parent',
      hideOnMobile: true,
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate">{s.parent_full_name || '-'}</p>
          <p className="text-xs text-slate-500">{s.parent_mobile}</p>
        </div>
      ),
    },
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
  ];

  return (
    <>
      <PageHeader
        title="Students"
        description="Student profiles of the school."
        actions={
          <>
            {can('student_prof/generate-roll-number/') && (
              <Button variant="outline" leftIcon={<ListOrdered className="h-4 w-4" />} onClick={() => setRollDialog(true)}>
                Roll numbers
              </Button>
            )}
            {can('student_prof/student_profile_create/') && (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/students/new')}>
                Add student
              </Button>
            )}
          </>
        }
      />
      <StudentTabs />
      <TableCard
        toolbar={
          <>
            <div className="flex w-full gap-2 sm:w-auto">
              <Select
                className="w-36"
                value={searchField}
                onChange={(e) => reset(setSearchField)(e.target.value)}
                options={SEARCH_FIELDS}
                aria-label="Search in"
              />
              <SearchInput value={search} onChange={reset(setSearch)} placeholder="Search students" className="min-w-0 flex-1 sm:w-56" />
            </div>
            <Combobox
              className="w-full sm:w-36"
              value={year}
              onChange={(v) => {
                reset(setYear)(v);
                setStandard('');
                setDivision('');
              }}
              options={classrooms.yearOptions}
              placeholder="All years"
            />
            <Combobox
              className="w-[calc(50%-0.25rem)] sm:w-32"
              value={standard}
              onChange={(v) => {
                reset(setStandard)(v);
                setDivision('');
              }}
              options={classrooms.standardOptions(year || undefined)}
              placeholder="Standard"
            />
            <Combobox
              className="w-[calc(50%-0.25rem)] sm:w-28"
              value={division}
              onChange={reset(setDivision)}
              options={standard ? classrooms.divisionOptions(standard, year || undefined) : []}
              placeholder="Division"
              disabled={!standard}
            />
            <Select className="sm:w-28" value={gender} onChange={(e) => reset(setGender)(e.target.value)} options={GENDERS} placeholder="Gender" aria-label="Gender" />
            <Select
              className="sm:w-32"
              value={status}
              onChange={(e) => reset(setStatus)(e.target.value)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive / left' },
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
          emptyTitle="No students found"
          emptyDescription="Change the filters, or add a student."
          onRowClick={(s) => navigate(`/students/${s.id}`)}
          actions={(s) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/students/${s.id}`)} />
              {can('student_prof/student_update/') && (
                <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => navigate(`/students/${s.id}/edit`)} />
              )}
            </>
          )}
        />
      </TableCard>

      <EntityFormModal
        open={rollDialog}
        title="Generate roll numbers"
        description="Numbers the whole class 001, 002... in the chosen order. Existing roll numbers of the class are replaced."
        size="md"
        submitLabel="Generate"
        fields={(values, setValue) => [
          {
            name: 'academic_year',
            label: 'Academic year',
            type: 'combobox',
            required: true,
            options: classrooms.yearOptions,
            onValueChange: () => {
              setValue('standard', '');
              setValue('division', '');
            },
          },
          { name: 'standard', label: 'Standard', type: 'combobox', required: true, options: classrooms.standardOptions(values.academic_year), onValueChange: () => setValue('division', '') },
          { name: 'division', label: 'Division', type: 'combobox', required: true, options: classrooms.divisionOptions(values.standard, values.academic_year) },
          { name: 'roll_number_type', label: 'Order by', type: 'select', required: true, options: ROLL_NUMBER_TYPES },
        ]}
        initialValues={{ academic_year: year, standard, division, roll_number_type: 'surname' }}
        onClose={() => setRollDialog(false)}
        onSubmit={async (v) => {
          const result = await studentsApi.generateRollNumbers({
            school: schoolId,
            standard: v.standard,
            division: v.division,
            roll_number_type: v.roll_number_type,
            academic_year: v.academic_year,
          });
          toast.success('Roll numbers generated', `${result.data.roll_numbers?.length ?? 0} students numbered.`);
          setRollDialog(false);
          reload();
        }}
      />
    </>
  );
}
