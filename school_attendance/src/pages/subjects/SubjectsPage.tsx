import { useState } from 'react';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { academicsApi, type Subject } from '@/api/academics';
import type { Filters } from '@/api/schools';
import { errorMessage } from '@/api/errors';
import { Badge, Button, ConfirmDialog, IconButton, Modal, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAssignments } from '@/hooks/useAcademics';
import { useClassrooms, useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SubjectTabs } from './SubjectTabs';

export function SubjectsPage() {
  useDocumentTitle('Subjects');
  return <RequireSchool>{(schoolId) => <Subjects schoolId={schoolId} />}</RequireSchool>;
}

const SEARCH_FIELDS = [
  { value: 'name__icontains', label: 'Name' },
  { value: 'code__icontains', label: 'Code' },
];

/** subject_filter with server pagination; create / edit / view / soft delete (admins). */
function Subjects({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [searchField, setSearchField] = useState('name__icontains');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [editing, setEditing] = useState<Subject | 'new' | null>(null);
  const [viewing, setViewing] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);

  const filters: Filters = { school: schoolId };
  if (search.trim()) filters[searchField] = search.trim();
  if (status) filters.is_active = status === 'active';
  const { data, loading, error, reload } = useAsync(
    () => academicsApi.filterSubjects(filters, { page, page_size: pageSize }),
    [schoolId, searchField, search, status, page, pageSize],
  );
  const current = editing && editing !== 'new' ? editing : null;
  const rows = (data?.data ?? []).slice().sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Subjects"
        description="Subjects taught in the school. They are used by assignments, timetables, homework and exams."
        actions={
          can('school_homework/subject_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New subject
            </Button>
          )
        }
      />
      <SubjectTabs />
      <TableCard
        toolbar={
          <>
            <div className="flex w-full gap-2 sm:w-auto">
              <Select className="w-28" value={searchField} onChange={(e) => setSearchField(e.target.value)} options={SEARCH_FIELDS} aria-label="Search in" />
              <SearchInput
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Search subjects"
                className="min-w-0 flex-1 sm:w-56"
              />
            </div>
            <Select
              className="sm:w-32"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Deleted' },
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
          columns={[
            { key: 'name', header: 'Subject', sortValue: (s) => s.name, render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
            { key: 'code', header: 'Code', sortValue: (s) => s.code },
            { key: 'description', header: 'Description', hideOnMobile: true, render: (s) => <span className="line-clamp-1 text-slate-600">{s.description || '-'}</span> },
            { key: 'is_active', header: 'Status', render: (s) => <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Deleted'}</Badge> },
          ]}
          rows={rows}
          rowKey={(s) => s.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No subjects"
          emptyDescription={can('school_homework/subject_create/') ? 'Add the subjects your school teaches.' : undefined}
          onRowClick={setViewing}
          actions={(s) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => setViewing(s)} />
              {can('school_homework/subject_update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(s)} />}
              {can('school_homework/subject_delete/') && s.is_active && (
                <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(s)} />
              )}
            </>
          )}
        />
      </TableCard>

      <SubjectDetails schoolId={schoolId} subject={viewing} onClose={() => setViewing(null)} />
      <EntityFormModal
        open={editing !== null}
        title={current ? `Edit ${current.name}` : 'New subject'}
        size="md"
        fields={[
          { name: 'name', label: 'Name', required: true, maxLength: 255 },
          { name: 'code', label: 'Code', required: true, maxLength: 20, upper: true, hint: 'Short code, e.g. MATH' },
          { name: 'description', label: 'Description', type: 'textarea', wide: true },
          ...(current ? [{ name: 'is_active', label: 'Active', type: 'checkbox' as const, wide: true }] : []),
        ]}
        initialValues={{
          name: current?.name ?? '',
          code: current?.code ?? '',
          description: current?.description ?? '',
          is_active: String(current?.is_active ?? true),
        }}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const payload = { school: schoolId, name: v.name.trim(), code: v.code.trim(), description: v.description.trim() || null, is_active: v.is_active !== 'false' };
          if (current) await academicsApi.updateSubject({ ...payload, id: current.id });
          else await academicsApi.createSubject(payload);
          toast.success(current ? 'Subject updated' : 'Subject created');
          setEditing(null);
          reload();
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name}?`}
        message="The subject is marked inactive (soft delete). Existing homework, timetables and marks keep it."
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await academicsApi.deleteSubject(deleting.id);
            toast.success('Subject deleted');
            reload();
          } catch (err) {
            toast.error('Could not delete', errorMessage(err));
          } finally {
            setDeleting(null);
          }
        }}
      />
    </>
  );
}

/** Subject details with the teachers and classes it is assigned to. */
function SubjectDetails({ schoolId, subject, onClose }: { schoolId: number; subject: Subject | null; onClose: () => void }) {
  const { can } = usePermissions();
  const canSeeAssignments = can('school_homework/teacher-subject/all/');
  const assignments = useAssignments(subject && canSeeAssignments ? schoolId : null);
  const classrooms = useClassrooms(subject && canSeeAssignments ? schoolId : null);
  const teachers = useTeacherNames(subject && canSeeAssignments ? schoolId : null);
  const rows = subject ? assignments.rows.filter((a) => a.subject === subject.id) : [];
  return (
    <Modal open={subject !== null} onClose={onClose} size="lg" title={subject?.name ?? ''} description={subject?.code ? `Code ${subject.code}` : undefined}>
      {subject && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone={subject.is_active ? 'success' : 'neutral'}>{subject.is_active ? 'Active' : 'Deleted'}</Badge>
          </div>
          <p className="whitespace-pre-line text-sm text-slate-700">{subject.description || 'No description.'}</p>
          {canSeeAssignments && (
            <div>
              <p className="mb-2 text-sm font-medium text-slate-800">Taught by</p>
              <DataTable
                columns={[
                  { key: 'teacher', header: 'Teacher', render: (a) => teachers.name(a.teacher) || `Teacher #${a.teacher}` },
                  {
                    key: 'classroom',
                    header: 'Class',
                    render: (a) => {
                      const c = classrooms.find(a.classroom);
                      return c ? `${c.standard} - ${c.division}` : `#${a.classroom}`;
                    },
                  },
                  { key: 'academic_year', header: 'Year' },
                ]}
                rows={rows}
                rowKey={(a) => a.id}
                loading={assignments.loading}
                error={assignments.error}
                onRetry={assignments.reload}
                emptyTitle="Not assigned to any teacher yet"
              />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
