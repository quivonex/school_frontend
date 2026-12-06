import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ImagePlus, Images, Pencil, Plus, Trash2, Undo2, X } from 'lucide-react';
import { classroomsApi, type SchoolEvent } from '@/api/classrooms';
import { errorMessage, isApiError } from '@/api/errors';
import { Alert, Button, Card, ConfirmDialog, EmptyState, ErrorState, FormField, IconButton, Input, Modal, PageHeader, Select, Skeleton, Textarea, useToast } from '@/components/ui';
import { Pagination, SearchInput, useClientTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { mediaUrl } from '@/utils/media';

export function EventsPage() {
  useDocumentTitle('Events');
  return <RequireSchool>{(schoolId) => <Events schoolId={schoolId} />}</RequireSchool>;
}

const today = () => new Date().toISOString().slice(0, 10);

/** School events with photo galleries (school_class/event_*). Delete is a soft delete. */
function Events({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const { data, loading, error, reload } = useAsync(
    async () => (await classroomsApi.events(schoolId)).slice().sort((a, b) => b.event_date.localeCompare(a.event_date)),
    [schoolId],
  );
  const [when, setWhen] = useState('');
  const filtered = useMemo(() => {
    const t = today();
    return (data ?? []).filter((e) => (when === 'upcoming' ? e.event_date >= t : when === 'past' ? e.event_date < t : true));
  }, [data, when]);
  const table = useClientTable<SchoolEvent>(filtered, (e) => `${e.event_name} ${e.event_description} ${e.remarks ?? ''} ${e.event_date}`, 25);
  const [editing, setEditing] = useState<SchoolEvent | 'new' | null>(null);
  const [viewing, setViewing] = useState<SchoolEvent | null>(null);
  const [deleting, setDeleting] = useState<SchoolEvent | null>(null);

  return (
    <>
      <PageHeader
        title="Events"
        description="Annual day, sports day, trips and other school events, with photos."
        actions={
          can('school_class/event_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New event
            </Button>
          )
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search events" className="w-full sm:w-72" />
        <Select
          className="sm:w-36"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          options={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'past', label: 'Past' },
          ]}
          placeholder="All dates"
          aria-label="When"
        />
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : table.pageRows.length === 0 ? (
        <Card>
          <EmptyState title="No events" description={table.search || when ? 'Change the search or filter.' : 'Create the first event.'} icon={<CalendarDays className="h-6 w-6" />} />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {table.pageRows.map((e) => {
            const cover = mediaUrl(e.gallery_images?.[0]?.image);
            return (
              <Card key={e.event_id} className="flex flex-col overflow-hidden">
                <button type="button" onClick={() => setViewing(e)} className="relative block h-40 bg-slate-100 text-left">
                  {cover ? (
                    <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-slate-300">
                      <Images className="h-10 w-10" />
                    </span>
                  )}
                  {e.gallery_images?.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-slate-900/70 px-2 py-0.5 text-xs text-white">{e.gallery_images.length} photos</span>
                  )}
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs font-medium text-primary-600">{formatDate(e.event_date)}</p>
                  <h3 className="mt-1 font-semibold text-slate-900">{e.event_name}</h3>
                  <p className="mt-1 line-clamp-3 flex-1 text-sm text-slate-600">{e.event_description}</p>
                  <div className="mt-3 flex justify-end gap-1">
                    {can('school_class/event_update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(e)} />}
                    {can('school_class/event_softdelete/') && <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(e)} />}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <div className="mt-4">
        <Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />
      </div>

      <EventViewer event={viewing} onClose={() => setViewing(null)} />
      <EventEditor
        schoolId={schoolId}
        event={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this event?"
        message={`"${deleting?.event_name}" is hidden from staff, students and parents.`}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await classroomsApi.deleteEvent(deleting.event_id);
            toast.success('Event deleted');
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

function EventViewer({ event, onClose }: { event: SchoolEvent | null; onClose: () => void }) {
  return (
    <Modal open={event !== null} onClose={onClose} size="xl" title={event?.event_name ?? ''} description={event ? formatDate(event.event_date) : undefined}>
      {event && (
        <div className="space-y-4">
          <p className="whitespace-pre-line text-sm text-slate-700">{event.event_description}</p>
          {event.remarks && <p className="text-sm text-slate-500">Remarks: {event.remarks}</p>}
          {event.gallery_images?.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {event.gallery_images.map((img) => {
                const url = mediaUrl(img.image);
                return url ? (
                  <a key={img.id} href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" loading="lazy" />
                  </a>
                ) : null;
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No photos.</p>
          )}
        </div>
      )}
    </Modal>
  );
}

const MAX_MB = 5;

function EventEditor({ schoolId, event, onClose, onSaved }: { schoolId: number; event: SchoolEvent | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const existing = event && event !== 'new' ? event : null;
  const [values, setValues] = useState({ event_name: '', event_date: today(), event_description: '', remarks: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [removeIds, setRemoveIds] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (event === null) return;
    setValues(
      existing
        ? { event_name: existing.event_name, event_date: existing.event_date, event_description: existing.event_description, remarks: existing.remarks ?? '' }
        : { event_name: '', event_date: today(), event_description: '', remarks: '' },
    );
    setErrors({});
    setImages([]);
    setRemoveIds([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  useEffect(() => {
    const urls = images.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [images]);

  const set = (k: keyof typeof values, v: string) => setValues((cur) => ({ ...cur, [k]: v }));
  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok: File[] = [];
    for (const f of Array.from(list)) {
      if (!f.type.startsWith('image/')) toast.error(`${f.name} is not an image.`);
      else if (f.size > MAX_MB * 1024 * 1024) toast.error(`${f.name} is larger than ${MAX_MB} MB.`);
      else ok.push(f);
    }
    setImages((cur) => [...cur, ...ok]);
  };

  const save = async () => {
    const found: Record<string, string> = {};
    if (!values.event_name.trim()) found.event_name = 'Event name is required.';
    if (!values.event_date) found.event_date = 'Date is required.';
    if (!values.event_description.trim()) found.event_description = 'Description is required.';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const fields = { school: schoolId, ...values, event_name: values.event_name.trim(), event_description: values.event_description.trim() };
      if (existing) await classroomsApi.updateEvent({ ...fields, id: existing.event_id }, images, removeIds);
      else await classroomsApi.createEvent(fields, images);
      toast.success(existing ? 'Event updated' : 'Event created');
      onSaved();
    } catch (err) {
      if (isApiError(err) && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setErrors({ _form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={event !== null}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={existing ? 'Edit event' : 'New event'}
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
        {errors._form && <Alert tone="danger">{errors._form}</Alert>}
        <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
          <FormField label="Event name" required error={errors.event_name}>
            <Input value={values.event_name} onChange={(e) => set('event_name', e.target.value)} maxLength={255} invalid={!!errors.event_name} />
          </FormField>
          <FormField label="Date" required error={errors.event_date}>
            <Input type="date" value={values.event_date} onChange={(e) => set('event_date', e.target.value)} invalid={!!errors.event_date} />
          </FormField>
        </div>
        <FormField label="Description" required error={errors.event_description}>
          <Textarea value={values.event_description} onChange={(e) => set('event_description', e.target.value)} rows={4} invalid={!!errors.event_description} />
        </FormField>
        <FormField label="Remarks">
          <Input value={values.remarks} onChange={(e) => set('remarks', e.target.value)} />
        </FormField>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">Photos</p>
            <Button size="sm" variant="outline" leftIcon={<ImagePlus className="h-4 w-4" />} onClick={() => inputRef.current?.click()}>
              Add photos
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {existing?.gallery_images?.map((img) => {
              const removed = removeIds.includes(img.id);
              const url = mediaUrl(img.image);
              return (
                <div key={img.id} className="relative">
                  {url && <img src={url} alt="" className={`aspect-square w-full rounded-lg object-cover ${removed ? 'opacity-30 grayscale' : ''}`} />}
                  <button
                    type="button"
                    aria-label={removed ? 'Keep photo' : 'Remove photo'}
                    onClick={() => setRemoveIds((cur) => (removed ? cur.filter((x) => x !== img.id) : [...cur, img.id]))}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-700 shadow hover:text-red-600"
                  >
                    {removed ? <Undo2 className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                  </button>
                </div>
              );
            })}
            {previews.map((url, i) => (
              <div key={url} className="relative">
                <img src={url} alt="" className="aspect-square w-full rounded-lg object-cover ring-2 ring-primary-300" />
                <button
                  type="button"
                  aria-label="Remove new photo"
                  onClick={() => setImages((cur) => cur.filter((_, j) => j !== i))}
                  className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-700 shadow hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          {!existing?.gallery_images?.length && !previews.length && <p className="text-xs text-slate-400">No photos yet. Images up to {MAX_MB} MB each.</p>}
          {removeIds.length > 0 && <p className="mt-2 text-xs text-red-600">{removeIds.length} photo(s) will be removed when you save.</p>}
        </div>
      </div>
    </Modal>
  );
}
