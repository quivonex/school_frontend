import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Soup } from 'lucide-react';
import { studentName, studentsApi, type FoodLog, type Student } from '@/api/students';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Checkbox, Combobox, FormField, IconButton, Input, Modal, PageHeader, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { StudentTabs } from './StudentTabs';

export function FoodLogPage() {
  useDocumentTitle('Food log');
  return <RequireSchool>{(schoolId) => <FoodLogs schoolId={schoolId} />}</RequireSchool>;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Food log: which students ate the school meal on a date. The backend sends a push
 * notification to the parents of each student on create / update. There is no delete endpoint.
 */
function FoodLogs({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const { data, loading, error, reload } = useAsync(
    async () => (await studentsApi.foodLogs(schoolId)).slice().sort((a, b) => b.date.localeCompare(a.date)),
    [schoolId],
  );
  const table = useClientTable(data, (r) => `${r.date} ${formatDate(r.date)}`);
  const [editing, setEditing] = useState<FoodLog | 'new' | null>(null);

  return (
    <>
      <PageHeader
        title="Food log"
        description="Students who had the school meal, per day. Parents are notified when a log is saved."
        actions={
          can('student_prof/foodlog/create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New food log
            </Button>
          )
        }
      />
      <StudentTabs />
      <TableCard
        toolbar={<SearchInput value={table.search} onChange={table.setSearch} placeholder="Search by date (YYYY-MM-DD)" className="w-full sm:w-64" />}
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={[
            { key: 'date', header: 'Date', render: (r) => formatDate(r.date), sortValue: (r) => r.date },
            { key: 'students', header: 'Students', render: (r) => `${r.students.length} students`, sortValue: (r) => r.students.length },
          ]}
          rows={table.pageRows}
          rowKey={(r) => r.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No food logs yet"
          actions={(r) =>
            can('student_prof/foodlog/update/') && (
              <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(r)} />
            )
          }
        />
      </TableCard>
      <FoodLogEditor
        schoolId={schoolId}
        log={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
      />
    </>
  );
}

function FoodLogEditor({ schoolId, log, onClose, onSaved }: { schoolId: number; log: FoodLog | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const classrooms = useClassrooms(schoolId);
  const [date, setDate] = useState(today());
  const [classId, setClassId] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (log === null) return;
    setDate(log === 'new' ? today() : log.date);
    setSelected(new Set(log === 'new' ? [] : log.students));
    setClassId('');
    setFormError(null);
  }, [log]);

  const room = classrooms.find(Number(classId) || null);
  const students = useAsync(
    async () => (room ? (await studentsApi.byClass(schoolId, room.standard, room.division)).filter((s) => s.is_active && s.academic_year === room.academic_year) : []),
    [schoolId, room?.id],
  );
  const rows: Student[] = useMemo(
    () => (students.data ?? []).slice().sort((a, b) => String(a.roll_number).localeCompare(String(b.roll_number), 'en', { numeric: true })),
    [students.data],
  );
  const allChecked = rows.length > 0 && rows.every((s) => selected.has(s.id));

  const toggle = (id: number, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const save = async () => {
    if (!date) return setFormError('Choose a date.');
    if (selected.size === 0) return setFormError('Select at least one student.');
    setBusy(true);
    setFormError(null);
    try {
      const ids = Array.from(selected);
      if (log === 'new') await studentsApi.createFoodLog({ school: schoolId, date, students: ids });
      else if (log) await studentsApi.updateFoodLog({ id: log.id, school: schoolId, date, students: ids });
      toast.success('Food log saved', 'Parents of the selected students were notified.');
      onSaved();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={log !== null}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={log === 'new' ? 'New food log' : 'Edit food log'}
      description={`${selected.size} students selected`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Date" required>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
          <FormField label="Class" hint="Pick classes one by one; selections are kept.">
            <Combobox value={classId} onChange={setClassId} options={classrooms.classroomOptions()} loading={classrooms.loading} />
          </FormField>
        </div>
        {room && (
          <div className="rounded-lg border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
              <Checkbox
                label={`All of ${room.standard} - ${room.division}`}
                checked={allChecked}
                onChange={(e) => rows.forEach((s) => toggle(s.id, e.target.checked))}
              />
              <Soup className="h-4 w-4 text-slate-400" />
            </div>
            <div className="grid max-h-72 gap-2 overflow-y-auto p-3 sm:grid-cols-2">
              {students.loading && <p className="text-sm text-slate-500">Loading students...</p>}
              {!students.loading && rows.length === 0 && <p className="text-sm text-slate-500">No active students in this class.</p>}
              {rows.map((s) => (
                <Checkbox
                  key={s.id}
                  label={studentName(s)}
                  description={s.roll_number ? `Roll ${s.roll_number}` : undefined}
                  checked={selected.has(s.id)}
                  onChange={(e) => toggle(s.id, e.target.checked)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
