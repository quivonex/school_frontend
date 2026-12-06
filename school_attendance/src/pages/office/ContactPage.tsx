import { useState } from 'react';
import { Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { HELP_NUMBER_RE, officeApi, type HelpNumber } from '@/api/office';
import { Button, Card, CardBody, CardHeader, EmptyState, ErrorState, FileInput, FormField, IconButton, PageHeader, PageLoader, useToast } from '@/components/ui';
import { ConfirmIconButton } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { url as urlRule } from '@/utils/validators';
import { OfficeTabs } from './OfficeBits';

export function ContactPage() {
  useDocumentTitle('School contact');
  return <RequireSchool>{(schoolId) => <Contact schoolId={schoolId} />}</RequireSchool>;
}

const LINKS = ['website', 'facebook', 'instagram', 'twitter', 'linkedin'] as const;

/** The school's public contact card (shown in the apps) and its help-line numbers. */
function Contact({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const contact = useAsync(() => officeApi.contact(schoolId), [schoolId]);
  const numbers = useAsync(() => officeApi.helpNumbers(schoolId), [schoolId]);
  const [editing, setEditing] = useState(false);
  const [logo, setLogo] = useState<File | null>(null);
  const [number, setNumber] = useState<HelpNumber | 'new' | null>(null);
  const c = contact.data;
  const canEdit = c ? can('school_contact_us/contact_us_update/') : can('school_contact_us/contact_us_create/');

  if (contact.loading) return <PageLoader />;
  if (contact.error) return <ErrorState message={contact.error} onRetry={contact.reload} />;

  return (
    <>
      <PageHeader title="School contact" description="Contact details and help-line numbers shown in the mobile apps." />
      <OfficeTabs />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={c?.school_name || 'Contact details'}
            actions={
              canEdit && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Pencil className="h-4 w-4" />}
                  onClick={() => {
                    setLogo(null);
                    setEditing(true);
                  }}
                >
                  {c ? 'Edit' : 'Add'}
                </Button>
              )
            }
          />
          {c ? (
            <CardBody>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <Item label="Phone" value={c.phone_no} />
                <Item label="E-mail" value={c.email} />
                <div className="sm:col-span-2">
                  <Item label="Address" value={c.address} />
                </div>
                {LINKS.map((k) => (
                  <Item key={k} label={k[0].toUpperCase() + k.slice(1)} value={c[k]} link />
                ))}
              </dl>
            </CardBody>
          ) : (
            <EmptyState title="No contact details yet" />
          )}
        </Card>
        <Card>
          <CardHeader
            icon={<Phone className="h-5 w-5" />}
            title="Help-line numbers"
            actions={
              can('school_help/help_num_create/') && (
                <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setNumber('new')}>
                  Add
                </Button>
              )
            }
          />
          {numbers.loading ? (
            <PageLoader />
          ) : (numbers.data ?? []).length === 0 ? (
            <EmptyState title="No numbers yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {(numbers.data ?? []).map((n) => (
                <li key={n.id} className="flex items-center justify-between px-5 py-3">
                  <a href={`tel:${n.phone_number.replace(/\s/g, '')}`} className="font-medium text-slate-900">
                    {n.phone_number}
                  </a>
                  <div className="flex gap-1">
                    {can('school_help/help_num_update/') && <IconButton label="Edit number" icon={<Pencil className="h-4 w-4" />} onClick={() => setNumber(n)} />}
                    {can('school_help/help_num_delete/') && (
                      <ConfirmIconButton
                        label="Delete number"
                        icon={<Trash2 className="h-4 w-4" />}
                        title="Delete this number?"
                        message={n.phone_number}
                        confirmLabel="Delete"
                        success="Number deleted"
                        action={() => officeApi.deleteHelpNumber(n.id)}
                        onDone={numbers.reload}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <EntityFormModal
        open={editing}
        title={c ? 'Edit contact details' : 'Add contact details'}
        initialValues={{
          school_name: c?.school_name?.trim() ?? '',
          phone_no: c?.phone_no ?? '',
          email: c?.email ?? '',
          address: c?.address ?? '',
          ...Object.fromEntries(LINKS.map((k) => [k, c?.[k] ?? ''])),
        }}
        fields={[
          { name: 'school_name', label: 'School name', required: true, maxLength: 255, wide: true },
          { name: 'phone_no', label: 'Phone', required: true, maxLength: 15, inputMode: 'tel' },
          { name: 'email', label: 'E-mail', type: 'email' },
          { name: 'address', label: 'Address', type: 'textarea', wide: true },
          ...LINKS.map((k) => ({ name: k, label: `${k[0].toUpperCase()}${k.slice(1)} link`, type: 'url' as const, validators: [urlRule] })),
        ]}
        onClose={() => setEditing(false)}
        onSubmit={async (v) => {
          const fields: Record<string, unknown> = { ...v, ...(logo ? { school_logo: logo } : {}) };
          if (c) await officeApi.updateContact({ school_id: schoolId, ...fields });
          else await officeApi.createContact({ school: schoolId, ...fields });
          toast.success('Contact details saved');
          setEditing(false);
          contact.reload();
        }}
      >
        <FormField label="Logo" className="mt-4">
          <FileInput value={logo} onChange={setLogo} accept="image/*" currentUrl={c?.school_logo} />
        </FormField>
      </EntityFormModal>

      <EntityFormModal
        open={number !== null}
        title={number && number !== 'new' ? 'Edit number' : 'Add number'}
        size="md"
        initialValues={{ phone_number: number && number !== 'new' ? number.phone_number : '+91 ' }}
        fields={[{ name: 'phone_number', label: 'Phone number', required: true, hint: 'Format: +91 9876543210', check: (v) => (HELP_NUMBER_RE.test(v.trim()) ? null : 'Use the format +91 9876543210.') }]}
        onClose={() => setNumber(null)}
        onSubmit={async (v) => {
          if (number && number !== 'new') await officeApi.updateHelpNumber(number.id, v.phone_number.trim());
          else await officeApi.addHelpNumber(schoolId, v.phone_number.trim());
          toast.success('Number saved');
          setNumber(null);
          numbers.reload();
        }}
      />
    </>
  );
}

function Item({ label, value, link }: { label: string; value: string | null | undefined; link?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="break-words text-slate-900">
        {value ? (
          link ? (
            <a href={value} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">
              {value}
            </a>
          ) : (
            value
          )
        ) : (
          '-'
        )}
      </dd>
    </div>
  );
}
