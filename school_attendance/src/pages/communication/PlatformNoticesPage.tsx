import { useState } from 'react';
import { Paperclip, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { communicationApi, type PlatformNotice } from '@/api/communication';
import { Badge, Button, Card, CardBody, EmptyState, ErrorState, FileInput, FormField, IconButton, PageHeader, PageLoader, useToast } from '@/components/ui';
import { ConfirmIconButton } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { CommunicationTabs, MultiPick } from './CommunicationBits';

/**
 * Notices from the super admin to schools (superuser/school_notice). The super admin writes and
 * targets them; school users see the ones sent to their school.
 */
export function PlatformNoticesPage() {
  useDocumentTitle('Platform notices');
  const { role } = usePermissions();
  const { schoolId, schools } = useSchool();
  const toast = useToast();
  const isSuper = role === 'SUPERADMIN';
  const query = useAsync(async () => {
    const rows = isSuper ? await communicationApi.platformNotices() : schoolId ? await communicationApi.schoolPlatformNotices(schoolId) : [];
    return rows.filter((n) => n.flag !== false).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [isSuper, schoolId]);
  const [editing, setEditing] = useState<PlatformNotice | 'new' | null>(null);
  const [targets, setTargets] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const schoolName = (id: number) => schools.find((s) => s.id === id)?.school_name ?? `School #${id}`;

  return (
    <>
      <PageHeader
        title={isSuper ? 'Notices to schools' : 'From the platform'}
        description={isSuper ? 'Send a notice to one or more schools.' : 'Notices from the platform administrator to your school.'}
        actions={
          isSuper && (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setTargets([]);
                setFile(null);
                setEditing('new');
              }}
            >
              New notice
            </Button>
          )
        }
      />
      <CommunicationTabs />
      {query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : (query.data ?? []).length === 0 ? (
        <Card>
          <EmptyState icon={<Send className="h-6 w-6" />} title="No notices" />
        </Card>
      ) : (
        <div className="space-y-3">
          {(query.data ?? []).map((n) => (
            <Card key={n.id}>
              <CardBody className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(n.created_at)}</p>
                  </div>
                  {isSuper && (
                    <div className="flex items-center gap-1">
                      <IconButton
                        label="Edit"
                        icon={<Pencil className="h-4 w-4" />}
                        onClick={() => {
                          setTargets(n.school.map(String));
                          setFile(null);
                          setEditing(n);
                        }}
                      />
                      <ConfirmIconButton
                        label="Delete notice"
                        icon={<Trash2 className="h-4 w-4" />}
                        title="Delete this notice?"
                        message="It is hidden from every school."
                        confirmLabel="Delete"
                        success="Notice deleted"
                        action={() => communicationApi.deletePlatformNotice(n.id)}
                        onDone={query.reload}
                      />
                    </div>
                  )}
                </div>
                <p className="whitespace-pre-line text-sm text-slate-700">{n.message}</p>
                {isSuper && (
                  <div className="flex flex-wrap gap-1">
                    {n.school.map((id) => (
                      <Badge key={id}>{schoolName(id)}</Badge>
                    ))}
                  </div>
                )}
                {n.file && (
                  <a href={n.file} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
                    <Paperclip className="h-4 w-4" /> Attachment
                  </a>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}
      <EntityFormModal
        open={editing !== null}
        title={current ? 'Edit notice' : 'New notice to schools'}
        submitLabel={current ? 'Save' : 'Send'}
        initialValues={{ title: current?.title ?? '', message: current?.message ?? '' }}
        fields={[
          { name: 'title', label: 'Title', required: true, maxLength: 255, wide: true },
          { name: 'message', label: 'Message', type: 'textarea', required: true, wide: true },
        ]}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          if (targets.length === 0) throw new Error('Choose at least one school.');
          const fields = { title: v.title.trim(), message: v.message.trim(), school: targets.map(Number) };
          if (current) await communicationApi.updatePlatformNotice({ id: current.id, ...fields }, file);
          else await communicationApi.createPlatformNotice(fields, file);
          toast.success(current ? 'Notice updated' : 'Notice sent');
          setEditing(null);
          query.reload();
        }}
      >
        <FormField label="Schools" className="mt-4" required>
          <MultiPick options={schools.map((s) => ({ value: String(s.id), label: s.school_name, description: s.register_number }))} value={targets} onChange={setTargets} />
        </FormField>
        <FormField label="Attachment" className="mt-4">
          <FileInput value={file} onChange={setFile} accept=".pdf,image/*" maxSizeMb={10} currentUrl={current?.file} />
        </FormField>
      </EntityFormModal>
    </>
  );
}
