import { useState } from 'react';
import { Eye, Landmark, Pencil, Plus, Search } from 'lucide-react';
import { schoolsApi, type Trust } from '@/api/schools';
import { compact } from '@/api/lists';
import { errorMessage } from '@/api/errors';
import { Badge, Button, FileInput, FormField, IconButton, Input, Modal, PageHeader, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import type { FieldDef } from '@/components/form/EntityForm';
import { usePermissions } from '@/auth/useAuth';
import { useTrusts } from '@/hooks/useTrusts';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, str } from '@/utils/format';
import { decimal, email, url } from '@/utils/validators';

const RECENT_KEY = 'school.recent_trusts';

function readRecent(): number[] {
  try {
    return (JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]') as unknown[]).map(Number).filter(Boolean);
  } catch {
    return [];
  }
}

const FIELDS: FieldDef[] = [
  { name: 'name', label: 'Trust name', required: true, maxLength: 255 },
  { name: 'registration_number', label: 'Registration number', required: true, maxLength: 100 },
  { name: 'trustee_name', label: 'Trustee name', required: true, maxLength: 255 },
  { name: 'established_date', label: 'Established on', type: 'date', required: true },
  { name: 'contact_email', label: 'Contact e-mail', type: 'email', required: true, validators: [email] },
  { name: 'phone_number', label: 'Phone number', maxLength: 20, inputMode: 'tel' },
  { name: 'website', label: 'Website', type: 'url', validators: [url], placeholder: 'https://' },
  { name: 'slogan', label: 'Slogan', maxLength: 255 },
  { name: 'latitude', label: 'Latitude', validators: [decimal], inputMode: 'decimal', hint: 'Decimal degrees, e.g. 18.5204' },
  { name: 'longitude', label: 'Longitude', validators: [decimal], inputMode: 'decimal', hint: 'Decimal degrees, e.g. 73.8567' },
  { name: 'address', label: 'Address', type: 'textarea', required: true },
  { name: 'is_active', label: 'Active', type: 'checkbox' },
];

function toValues(trust: Trust | null): Record<string, string> {
  if (!trust) return { is_active: 'true' };
  return Object.fromEntries(FIELDS.map((f) => [f.name, str(trust[f.name as keyof Trust])]));
}

/**
 * Trusts (super admin). The list comes from school/trust_list/ (every active trust); trusts
 * created in this browser or opened by id are added so they show at once.
 */
export function TrustsPage() {
  useDocumentTitle('Trusts');
  const toast = useToast();
  const { can } = usePermissions();
  const [extra, setExtra] = useState<number[]>(readRecent);
  const { data, loading, error, reload } = useTrusts(extra);
  const table = useClientTable(data?.trusts, (t) => `${t.name} ${t.registration_number} ${t.trustee_name} ${t.contact_email}`);
  const [editing, setEditing] = useState<Trust | null | 'new'>(null);
  const [viewing, setViewing] = useState<Trust | null>(null);
  const [logos, setLogos] = useState<{ trust_logo: File | null; trust_logo2: File | null }>({ trust_logo: null, trust_logo2: null });
  const [lookupId, setLookupId] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);

  const remember = (id: number) => {
    const next = Array.from(new Set([id, ...extra])).slice(0, 50);
    setExtra(next);
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* list helper only */
    }
  };

  const openForm = (trust: Trust | 'new') => {
    setLogos({ trust_logo: null, trust_logo2: null });
    setEditing(trust);
  };

  const save = async (values: Record<string, string>) => {
    const isNew = editing === 'new';
    const files = { trust_logo: logos.trust_logo ?? undefined, trust_logo2: logos.trust_logo2 ?? undefined };
    if (isNew) {
      const result = await schoolsApi.createTrust({ ...compact(values), ...files });
      remember(result.data.id);
      toast.success('Trust created', result.data.name);
    } else if (editing) {
      // Multipart: an empty optional field clears it on the server.
      const result = await schoolsApi.updateTrust({ ...values, id: editing.id, ...files });
      toast.success('Trust updated', result.data.name);
    }
    setEditing(null);
    reload();
  };

  const openById = async () => {
    const id = Number(lookupId);
    if (!Number.isInteger(id) || id <= 0) return;
    setLookupBusy(true);
    try {
      const result = await schoolsApi.getTrust(id);
      remember(result.data.id);
      setViewing(result.data);
      setLookupId('');
    } catch (err) {
      toast.error('Trust not found', errorMessage(err));
    } finally {
      setLookupBusy(false);
    }
  };

  const columns: Column<Trust>[] = [
    {
      key: 'name',
      header: 'Trust',
      sortValue: (t) => t.name,
      render: (t) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{t.name}</p>
          <p className="truncate text-xs text-slate-500">Reg. {t.registration_number}</p>
        </div>
      ),
    },
    { key: 'trustee_name', header: 'Trustee', sortValue: (t) => t.trustee_name },
    { key: 'contact_email', header: 'E-mail', hideOnMobile: true },
    { key: 'schools', header: 'Schools', align: 'center', render: (t) => data?.schoolCount(t.id) ?? 0 },
    { key: 'is_active', header: 'Status', render: (t) => <Badge tone={t.is_active ? 'success' : 'neutral'}>{t.is_active ? 'Active' : 'Inactive'}</Badge> },
  ];

  const current = editing && editing !== 'new' ? editing : null;

  return (
    <>
      <PageHeader
        title="Trusts"
        description="Trusts that run the schools."
        actions={
          can('school/trust_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => openForm('new')}>
              New trust
            </Button>
          )
        }
      />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search trusts" className="w-full sm:w-72" />
            <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
              <Input
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value.replace(/\D/g, ''))}
                inputMode="numeric"
                placeholder="Trust ID"
                aria-label="Trust ID"
                className="w-28"
                onKeyDown={(e) => e.key === 'Enter' && openById()}
              />
              <Button variant="outline" leftIcon={<Search className="h-4 w-4" />} loading={lookupBusy} onClick={openById} disabled={!lookupId}>
                Open
              </Button>
            </div>
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(t) => t.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle={table.search ? 'No trusts match your search' : 'No trusts yet'}
          emptyDescription={!table.search && 'Create the first trust, or open an existing one by ID.'}
          onRowClick={setViewing}
          actions={(t) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => setViewing(t)} />
              {can('school/trust_update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => openForm(t)} />}
            </>
          )}
        />
      </TableCard>

      <EntityFormModal
        open={editing !== null}
        title={editing === 'new' ? 'New trust' : `Edit ${current?.name ?? 'trust'}`}
        fields={FIELDS}
        initialValues={toValues(current)}
        onSubmit={save}
        onClose={() => setEditing(null)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Logo" hint="PNG or JPG, up to 5 MB.">
            <FileInput
              accept="image/*"
              value={logos.trust_logo}
              currentUrl={current?.trust_logo}
              onChange={(file) => setLogos((l) => ({ ...l, trust_logo: file }))}
              onError={(message) => toast.error('File not accepted', message)}
            />
          </FormField>
          <FormField label="Second logo" hint="Optional.">
            <FileInput
              accept="image/*"
              value={logos.trust_logo2}
              currentUrl={current?.trust_logo2}
              onChange={(file) => setLogos((l) => ({ ...l, trust_logo2: file }))}
              onError={(message) => toast.error('File not accepted', message)}
            />
          </FormField>
        </div>
      </EntityFormModal>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        size="lg"
        title={
          <span className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-primary-600" />
            {viewing?.name}
          </span>
        }
        description={viewing ? `Registration ${viewing.registration_number} · ID ${viewing.id}` : undefined}
        footer={
          viewing &&
          can('school/trust_update/') && (
            <Button
              leftIcon={<Pencil className="h-4 w-4" />}
              onClick={() => {
                const trust = viewing;
                setViewing(null);
                openForm(trust);
              }}
            >
              Edit
            </Button>
          )
        }
      >
        {viewing && (
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {[
              ['Trustee', viewing.trustee_name],
              ['Established', formatDate(viewing.established_date)],
              ['E-mail', viewing.contact_email],
              ['Phone', viewing.phone_number],
              ['Website', viewing.website],
              ['Slogan', viewing.slogan],
              ['Location', viewing.latitude && viewing.longitude ? `${viewing.latitude}, ${viewing.longitude}` : null],
              ['Status', viewing.is_active ? 'Active' : 'Inactive'],
              ['Schools', String(data?.schoolCount(viewing.id) ?? 0)],
              ['Address', viewing.address],
            ].map(([label, value]) => (
              <div key={label} className={label === 'Address' ? 'sm:col-span-2' : undefined}>
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="mt-0.5 break-words text-slate-800">{value || '-'}</dd>
              </div>
            ))}
            {(viewing.trust_logo || viewing.trust_logo2) && (
              <div className="flex gap-3 sm:col-span-2">
                {[viewing.trust_logo, viewing.trust_logo2].filter(Boolean).map((src) => (
                  <img key={src} src={src as string} alt="Trust logo" className="h-16 w-16 rounded-lg border border-slate-200 object-contain" />
                ))}
              </div>
            )}
          </dl>
        )}
      </Modal>
    </>
  );
}
