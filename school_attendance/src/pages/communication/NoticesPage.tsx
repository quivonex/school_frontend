import { useMemo, useState, type ReactNode } from 'react';
import { EyeOff, Megaphone, Paperclip, Pencil, Plus } from 'lucide-react';
import { AUDIENCE_LABELS, NOTICE_AUDIENCES, communicationApi, type Notice, type NoticeAudience } from '@/api/communication';
import { studentsApi } from '@/api/students';
import { Badge, Button, Card, CardBody, EmptyState, ErrorState, FileInput, FormField, IconButton, PageHeader, PageLoader, Select, useToast } from '@/components/ui';
import { ConfirmIconButton, SearchInput } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { useAuth, usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { CommunicationTabs, MultiPick } from './CommunicationBits';

export function NoticesPage() {
  useDocumentTitle('Notices');
  const { role } = usePermissions();
  return <RequireSchool>{(schoolId) => (role === 'STUDENT' || role === 'TEACHER' ? <MyNotices /> : <SchoolNotices schoolId={schoolId} />)}</RequireSchool>;
}

function NoticeCard({ n, actions, audience }: { n: Notice; actions?: ReactNode; audience?: string }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">{n.title}</p>
            <p className="text-xs text-slate-500">{formatDateTime(n.created_at)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Badge tone="primary">{audience ?? AUDIENCE_LABELS[n.audience] ?? n.audience}</Badge>
            {actions}
          </div>
        </div>
        <p className="whitespace-pre-line text-sm text-slate-700">{n.message}</p>
        {n.file && (
          <a href={n.file} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
            <Paperclip className="h-4 w-4" /> Attachment
          </a>
        )}
      </CardBody>
    </Card>
  );
}

/** Notices meant for the signed-in student or teacher (All, their group, or selected for them). */
function MyNotices() {
  const { user } = useAuth();
  const id = user?.profile_id ?? null;
  const who = user?.role === 'STUDENT' ? 'student' : 'teacher';
  const query = useAsync(async () => (id ? communicationApi.myNotices(who === 'student' ? { student_id: id } : { teacher_id: id }) : []), [id, who]);
  const rows = (query.data ?? []).filter((n) => n.is_active).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <>
      <PageHeader title="Notices" description="School notices for you." />
      <CommunicationTabs />
      {query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Megaphone className="h-6 w-6" />} title="No notices" />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((n) => (
            <NoticeCard key={n.id} n={n} />
          ))}
        </div>
      )}
    </>
  );
}

/**
 * All active notices of the school. Admins create them (with an optional file and a target
 * audience), edit the text and unpublish. See api/communication.ts for why the audience cannot
 * be changed after sending.
 */
function SchoolNotices({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const canCreate = can('school/notice/create/');
  const canEdit = can('school/notice/update/');
  const query = useAsync(() => communicationApi.notices(schoolId), [schoolId]);
  const teachers = useTeacherNames(canCreate ? schoolId : null);
  const students = useAsync(async () => (canCreate ? ((await studentsApi.filter({ school: schoolId, is_active: true })).data ?? []) : []), [schoolId, canCreate]);
  const [search, setSearch] = useState('');
  const [audience, setAudience] = useState('');
  const [editing, setEditing] = useState<Notice | 'new' | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [people, setPeople] = useState<string[]>([]);
  const [aud, setAud] = useState<NoticeAudience>('All');
  const current = editing && editing !== 'new' ? editing : null;

  const rows = useMemo(
    () =>
      (query.data ?? [])
        .filter((n) => (audience ? n.audience === audience : true))
        .filter((n) => `${n.title} ${n.message}`.toLowerCase().includes(search.trim().toLowerCase()))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [query.data, audience, search],
  );
  const studentOptions = (students.data ?? []).map((s) => ({ value: String(s.id), label: [s.first_name, s.last_name].filter(Boolean).join(' '), description: `${s.standard} - ${s.division}` }));

  return (
    <>
      <PageHeader
        title="School notices"
        description="Announcements for everyone, a group, or chosen teachers or students. Mobile app users also get a push notification."
        actions={
          canCreate && (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setFile(null);
                setPeople([]);
                setAud('All');
                setEditing('new');
              }}
            >
              New notice
            </Button>
          )
        }
      />
      <CommunicationTabs />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search notices" className="w-full sm:w-64" />
        <Select
          className="sm:w-52"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          options={NOTICE_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABELS[a] }))}
          placeholder="All audiences"
          aria-label="Audience"
        />
      </div>
      {query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Megaphone className="h-6 w-6" />} title="No notices" />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((n) => (
            <NoticeCard
              key={n.id}
              n={n}
              audience={
                n.audience === 'SelectedTeachers' ? `${n.teachers.length} teacher(s)` : n.audience === 'SelectedStudents' ? `${n.students.length} student(s)` : undefined
              }
              actions={
                canEdit && (
                  <>
                    <IconButton
                      label="Edit text"
                      icon={<Pencil className="h-4 w-4" />}
                      onClick={() => {
                        setFile(null);
                        setEditing(n);
                      }}
                    />
                    <ConfirmIconButton
                      label="Unpublish"
                      icon={<EyeOff className="h-4 w-4" />}
                      title="Unpublish this notice?"
                      message="It disappears from the lists and the apps. The backend has no way to publish it again from here."
                      confirmLabel="Unpublish"
                      success="Notice unpublished"
                      action={() => communicationApi.setNoticeActive(n.id, false)}
                      onDone={query.reload}
                    />
                  </>
                )
              }
            />
          ))}
        </div>
      )}

      <EntityFormModal
        open={editing !== null}
        title={current ? 'Edit notice' : 'New notice'}
        description={current ? 'Only the title, message and file can be changed.' : undefined}
        submitLabel={current ? 'Save' : 'Publish'}
        initialValues={{ title: current?.title ?? '', message: current?.message ?? '', audience: current?.audience ?? 'All' }}
        fields={(v) => [
          { name: 'title', label: 'Title', required: true, maxLength: 255, wide: true },
          { name: 'message', label: 'Message', type: 'textarea', required: true, wide: true },
          {
            name: 'audience',
            label: 'Send to',
            type: 'select',
            required: true,
            options: NOTICE_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABELS[a] })),
            disabled: !!current,
            hidden: !!current,
            onValueChange: (a) => {
              setPeople([]);
              setAud(a as NoticeAudience);
            },
            hint: v.audience === 'Parents' ? 'Parents read notices in the student app.' : undefined,
          },
        ]}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const aud = v.audience as NoticeAudience;
          if (current) {
            await communicationApi.editNotice({ id: current.id, school: schoolId, title: v.title.trim(), message: v.message.trim() }, file);
            toast.success('Notice updated');
          } else {
            if ((aud === 'SelectedTeachers' || aud === 'SelectedStudents') && people.length === 0) throw new Error(`Choose at least one ${aud === 'SelectedTeachers' ? 'teacher' : 'student'}.`);
            const ids = people.map(Number);
            await communicationApi.createNotice(
              { school: schoolId, title: v.title.trim(), message: v.message.trim(), audience: aud, ...(aud === 'SelectedTeachers' ? { teachers: ids } : aud === 'SelectedStudents' ? { students: ids } : {}) },
              file,
            );
            toast.success('Notice published');
          }
          setEditing(null);
          query.reload();
        }}
      >
        {!current && (aud === 'SelectedTeachers' || aud === 'SelectedStudents') && (
          <FormField label={aud === 'SelectedTeachers' ? 'Teachers' : 'Students'} className="mt-4" required>
            <MultiPick options={aud === 'SelectedTeachers' ? teachers.options : studentOptions} value={people} onChange={setPeople} />
          </FormField>
        )}
        <FormField label="Attachment" className="mt-4" hint="Optional. PDF or image.">
          <FileInput value={file} onChange={setFile} accept=".pdf,image/*" maxSizeMb={10} currentUrl={current?.file} />
        </FormField>
      </EntityFormModal>
    </>
  );
}
