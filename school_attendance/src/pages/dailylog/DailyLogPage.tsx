import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Download, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { dailyLogApi, type DailyLog } from '@/api/dailyLog';
import type { Filters } from '@/api/schools';
import { errorMessage } from '@/api/errors';
import { Badge, Button, Combobox, ConfirmDialog, IconButton, Input, Modal, PageHeader, useToast } from '@/components/ui';
import { DataTable, Pagination, TableCard } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyTeacherId, useSubjects } from '@/hooks/useAcademics';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';

export function DailyLogPage() {
  useDocumentTitle('Daily teacher log');
  return <RequireSchool>{(schoolId) => <DailyLogs schoolId={schoolId} />}</RequireSchool>;
}

const weekday = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' }) : '');

/** Daily teacher records (lectures taken each day), with the PDF report by date. */
function DailyLogs({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const myTeacherId = useMyTeacherId();
  const teachers = useTeacherNames(schoolId);
  const subjects = useSubjects(schoolId);
  const [teacher, setTeacher] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [viewing, setViewing] = useState<DailyLog | null>(null);
  const [deleting, setDeleting] = useState<DailyLog | null>(null);
  const [pdfBusy, setPdfBusy] = useState<number | null>(null);

  const filters: Filters = { school: schoolId, is_active: true };
  if (myTeacherId) filters.teacher = myTeacherId;
  else if (teacher) filters.teacher = Number(teacher);
  if (from) filters.date__gte = from;
  if (to) filters.date__lte = to;
  const { data, loading, error, reload } = useAsync(() => dailyLogApi.filter(filters, { page, page_size: pageSize }), [schoolId, teacher, from, to, page, pageSize]);
  const rows = (data?.data ?? []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const canWrite = (r: DailyLog) => can('DT/dailyteacher/save/') && (!myTeacherId || r.teacher === myTeacherId);

  const pdf = async (r: DailyLog) => {
    setPdfBusy(r.id);
    try {
      await dailyLogApi.pdf(r.teacher, r.date);
    } catch (err) {
      toast.error('Could not create the PDF', errorMessage(err));
    } finally {
      setPdfBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Daily teacher log"
        description="What each teacher taught every day: lectures, chapters, methods and assessment."
        actions={
          can('DT/dailyteacher/save/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/daily-log/new')}>
              New entry
            </Button>
          )
        }
      />
      <TableCard
        toolbar={
          <>
            {!myTeacherId && (
              <Combobox
                className="w-full sm:w-56"
                value={teacher}
                onChange={(v) => {
                  setTeacher(v);
                  setPage(1);
                }}
                options={teachers.options}
                placeholder="All teachers"
                clearable
              />
            )}
            <div className="flex items-center gap-2">
              <Input type="date" aria-label="From date" value={from} onChange={(e) => (setFrom(e.target.value), setPage(1))} className="w-40" />
              <span className="text-xs text-slate-400">to</span>
              <Input type="date" aria-label="To date" value={to} onChange={(e) => (setTo(e.target.value), setPage(1))} className="w-40" />
            </div>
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
            {
              key: 'date',
              header: 'Date',
              sortValue: (r) => r.date,
              render: (r) => (
                <div>
                  <p className="font-medium text-slate-900">{formatDate(r.date)}</p>
                  <p className="text-xs text-slate-500">{weekday(r.date)}</p>
                </div>
              ),
            },
            ...(myTeacherId ? [] : [{ key: 'teacher', header: 'Teacher', render: (r: DailyLog) => teachers.name(r.teacher) || `#${r.teacher}` }]),
            {
              key: 'lectures',
              header: 'Lectures',
              render: (r) => {
                const off = r.lec_descriptions.filter((l) => l.is_off).length;
                return (
                  <span className="flex flex-wrap gap-1">
                    <Badge tone="primary">{r.lec_descriptions.length - off} taken</Badge>
                    {off > 0 && <Badge tone="warning">{off} off</Badge>}
                  </span>
                );
              },
            },
            { key: 'today_spl', header: 'Special today', hideOnMobile: true, render: (r) => <span className="line-clamp-1 text-slate-600">{r.today_spl || '-'}</span> },
          ]}
          rows={rows}
          rowKey={(r) => r.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No entries"
          onRowClick={setViewing}
          actions={(r) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => setViewing(r)} />
              {can('DT/dailyteacher/retriveByDatePDF/') && (
                <IconButton label="PDF" icon={<Download className="h-4 w-4" />} disabled={pdfBusy !== null} onClick={() => pdf(r)} />
              )}
              {canWrite(r) && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => navigate(`/daily-log/${r.id}/edit`)} />}
              {canWrite(r) && can('DT/dailyteacher/delete/') && <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(r)} />}
            </>
          )}
        />
      </TableCard>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        size="xl"
        title={viewing ? `${formatDate(viewing.date)} · ${weekday(viewing.date)}` : ''}
        description={viewing ? teachers.name(viewing.teacher) : undefined}
      >
        {viewing && (
          <div className="space-y-4">
            {viewing.today_spl && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{viewing.today_spl}</p>}
            {viewing.lec_descriptions
              .slice()
              .sort((a, b) => a.lec_no - b.lec_no)
              .map((l) => (
                <div key={l.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">Lecture {l.lec_no}</span>
                    <span className="text-sm text-slate-600">
                      {l.class_name || ''} · {subjects.name(l.subject)}
                    </span>
                    {l.is_off && <Badge tone="warning">Off</Badge>}
                  </div>
                  {l.is_off ? (
                    <p className="mt-1 text-sm text-slate-600">{l.reason || 'No reason given.'}</p>
                  ) : (
                    <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                      {(
                        [
                          ['Chapter', l.chapter],
                          ['Learning outcomes', l.learning_outcomes],
                          ['Teaching methods', l.teaching_methods],
                          ['Teaching aids', l.teaching_aids],
                          ['Teacher activity', l.teacher_activity],
                          ['Student activity', l.student_activity],
                          ['Assessment', l.assessment],
                        ] as const
                      )
                        .filter(([, v]) => v)
                        .map(([label, v]) => (
                          <div key={label}>
                            <dt className="text-xs text-slate-500">{label}</dt>
                            <dd className="whitespace-pre-line text-slate-800">{v}</dd>
                          </div>
                        ))}
                    </dl>
                  )}
                </div>
              ))}
            {viewing.lec_descriptions.length === 0 && <p className="text-sm text-slate-500">No lectures recorded.</p>}
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this entry?"
        message={deleting ? `${formatDate(deleting.date)} is removed from the log (soft delete).` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await dailyLogApi.remove(deleting.id);
            toast.success('Entry deleted');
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
