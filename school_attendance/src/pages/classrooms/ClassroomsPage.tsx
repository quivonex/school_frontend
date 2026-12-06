import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, Pencil, Plus } from 'lucide-react';
import { classroomsApi, type Classroom } from '@/api/classrooms';
import type { Filters } from '@/api/schools';
import { Badge, Button, Combobox, IconButton, PageHeader, useToast } from '@/components/ui';
import { DataTable, Pagination, TableCard } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAcademicYears, useClassrooms, useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { wholeNumber } from '@/utils/validators';

export function ClassroomsPage() {
  useDocumentTitle('Classrooms');
  return <RequireSchool>{(schoolId) => <Classrooms schoolId={schoolId} />}</RequireSchool>;
}

/** school_class/classroom_filter/ with server pagination; create / edit one classroom at a time. */
function Classrooms({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const years = useAcademicYears(schoolId);
  const all = useClassrooms(schoolId);
  const teachers = useTeacherNames(schoolId);
  const [year, setYear] = useState('');
  const [standard, setStandard] = useState('');
  const [division, setDivision] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [editing, setEditing] = useState<Classroom | 'new' | null>(null);
  const activeYear = year || years.current;

  const filters: Filters = { school: schoolId };
  if (activeYear) filters.academic_year = activeYear;
  if (standard) filters.standard = standard;
  if (division) filters.division = division;
  const { data, loading, error, reload } = useAsync(
    () => classroomsApi.filter(filters, { page, page_size: pageSize }),
    [schoolId, activeYear, standard, division, page, pageSize],
  );
  const current = editing && editing !== 'new' ? editing : null;
  const knownStandards = all.standardOptions().map((o) => o.value);

  return (
    <>
      <PageHeader
        title="Classrooms"
        description="One classroom per standard + division + academic year, with its class teacher."
        actions={
          can('school_class/create_classroom/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New classroom
            </Button>
          )
        }
      />
      <TableCard
        toolbar={
          <>
            <Combobox
              className="w-full sm:w-40"
              value={activeYear}
              onChange={(v) => {
                setYear(v);
                setStandard('');
                setDivision('');
                setPage(1);
              }}
              options={years.options.length ? years.options : all.yearOptions}
              placeholder="Academic year"
              loading={years.loading}
            />
            <Combobox
              className="w-[calc(50%-0.25rem)] sm:w-32"
              value={standard}
              onChange={(v) => {
                setStandard(v);
                setDivision('');
                setPage(1);
              }}
              options={all.standardOptions(activeYear || undefined)}
              placeholder="Standard"
              clearable
            />
            <Combobox
              className="w-[calc(50%-0.25rem)] sm:w-28"
              value={division}
              onChange={(v) => {
                setDivision(v);
                setPage(1);
              }}
              options={standard ? all.divisionOptions(standard, activeYear || undefined) : []}
              placeholder="Division"
              disabled={!standard}
              clearable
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
          columns={[
            { key: 'class', header: 'Class', sortValue: (c) => `${c.standard}-${c.division}`, render: (c) => <span className="font-medium text-slate-900">{c.standard} - {c.division}</span> },
            { key: 'academic_year', header: 'Year' },
            { key: 'class_teacher', header: 'Class teacher', render: (c) => c.class_teacher_name || teachers.name(c.class_teacher) || <Badge tone="warning">Not assigned</Badge> },
            { key: 'total_students', header: 'Capacity', align: 'right', sortValue: (c) => c.total_students },
          ]}
          rows={data?.data ?? []}
          rowKey={(c) => c.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No classrooms"
          emptyDescription={activeYear ? `No classrooms for ${activeYear} yet.` : undefined}
          onRowClick={(c) => navigate(`/classrooms/${c.id}`)}
          actions={(c) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/classrooms/${c.id}`)} />
              {can('school_class/update_classroom/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(c)} />}
            </>
          )}
        />
      </TableCard>

      <EntityFormModal
        open={editing !== null}
        title={current ? `Edit ${current.standard} - ${current.division}` : 'New classroom'}
        size="md"
        fields={[
          { name: 'academic_year', label: 'Academic year', type: 'combobox', required: true, options: years.options },
          {
            name: 'standard',
            label: 'Standard',
            required: true,
            maxLength: 100,
            hint: knownStandards.length ? `Existing: ${knownStandards.slice(0, 12).join(', ')}` : 'e.g. 1, 2 ... 10, Nursery',
          },
          { name: 'division', label: 'Division', required: true, maxLength: 100, upper: true, hint: 'e.g. A' },
          { name: 'total_students', label: 'Capacity (students)', required: true, inputMode: 'numeric', validators: [wholeNumber] },
          { name: 'class_teacher', label: 'Class teacher', type: 'combobox', options: teachers.options, loading: teachers.loading, wide: true },
        ]}
        initialValues={{
          academic_year: current?.academic_year ?? activeYear,
          standard: current?.standard ?? standard,
          division: current?.division ?? '',
          total_students: current ? String(current.total_students) : '40',
          class_teacher: current?.class_teacher ? String(current.class_teacher) : '',
        }}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const payload = {
            school: schoolId,
            academic_year: v.academic_year,
            standard: v.standard.trim(),
            division: v.division.trim(),
            total_students: Number(v.total_students),
            class_teacher: v.class_teacher ? Number(v.class_teacher) : null,
          };
          if (current) await classroomsApi.update({ ...payload, id: current.id });
          else await classroomsApi.create(payload);
          toast.success(current ? 'Classroom updated' : 'Classroom created');
          setEditing(null);
          reload();
          all.reload();
        }}
      />
    </>
  );
}
