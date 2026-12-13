import { useEffect, useId, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Input } from '@/components/ui/Input';
import { Save } from 'lucide-react';
import { schoolsApi, type School } from '@/api/schools';
import { compact } from '@/api/lists';
import { Alert, Button, Card, CardBody, CardHeader, ErrorState, FileInput, FormField, PageHeader, PageLoader, useToast } from '@/components/ui';
import { EntityFields, rulesFrom, type FieldDef } from '@/components/form/EntityForm';
import { useForm } from '@/components/form/useForm';
import { useAuth } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { mastersApi, type PincodeLocation } from '@/api/masters';
import { errorMessage } from '@/api/errors';
import { useTrusts } from '@/hooks/useTrusts';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { SCHOOL_FIELDS, SCHOOL_SECTIONS, schoolToValues } from './schoolFields';

/** Create (super admin) or edit (super admin, or the school's own admin) a school. Multipart for files. */
export function SchoolFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const { user } = useAuth();
  useDocumentTitle(isNew ? 'New school' : 'Edit school');

  const allowed = isNew ? user?.role === 'SUPERADMIN' : user?.role === 'SUPERADMIN' || (user?.role === 'ADMIN' && String(user.school) === id);
  const existing = useAsync(async () => (isNew ? null : schoolsApi.getSchool(Number(id))), [id]);

  if (!allowed) return <ForbiddenPage />;
  if (existing.loading) return <PageLoader />;
  if (existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;
  return <SchoolForm key={id ?? 'new'} school={existing.data} />;
}

function SchoolForm({ school }: { school: School | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { reloadSchools } = useSchool();
  const [locations, setLocations] = useState<PincodeLocation[]>([]);
  const [lookupPin, setLookupPin] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [retry, setRetry] = useState(0);
  const trusts = useTrusts();
  const [files, setFiles] = useState<{ school_logo: File | null; grant_certificate: File | null }>({ school_logo: null, grant_certificate: null });

  const form = useForm({
    initialValues: schoolToValues(school),
    rules: rulesFrom(SCHOOL_FIELDS),
    onSubmit: async (values) => {
      if (lookupPin !== values.pin_code || lookupLoading || !locations.some((loc) => String(loc.id) === values.location_id)) {
        throw new Error('Select a valid locality for the entered PIN code.');
      }
      const payload = { ...values };
      for (const field of ['country', 'state_name', 'district_name', 'taluka_name']) delete payload[field];
      const upload = { school_logo: files.school_logo ?? undefined, grant_certificate: files.grant_certificate ?? undefined };
      const saved = school
        ? await schoolsApi.updateSchool({ ...payload, id: school.id, ...upload }) // empty values clear optional fields
        : await schoolsApi.createSchool({ ...compact(payload), ...upload });
      reloadSchools();
      toast.success(school ? 'School updated' : 'School created', saved?.school_name);
      navigate(`/platform/schools/${saved?.id ?? school?.id ?? ''}`, { replace: true });
    },
  });
  const { values, setValue } = form;

  const applyLocation = (loc: PincodeLocation | undefined) => {
    setValue('location_id', loc ? String(loc.id) : '');
    setValue('country', loc?.country ?? '');
    setValue('state_name', loc?.state_name ?? '');
    setValue('district_name', loc?.district_name ?? '');
    setValue('taluka_name', loc?.taluka_name ?? '');
    setValue('latitude', loc?.latitude ?? '');
    setValue('longitude', loc?.longitude ?? '');
  };

  // Cancel superseded requests and preserve exact GPS coordinates when loading an existing school.
  useEffect(() => {
    const pin = values.pin_code ?? '';
    const controller = new AbortController();
    setLocations([]);
    setLookupPin('');
    setLookupError('');
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setLookupLoading(false);
      return () => controller.abort();
    }
    setLookupLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const rows = await mastersApi.lookupPincode(pin, controller.signal);
        if (controller.signal.aborted) return;
        setLocations(rows);
        setLookupPin(pin);
        const existing = rows.find((loc) => String(loc.id) === values.location_id);
        if (existing) {
          setValue('country', existing.country ?? '');
          setValue('state_name', existing.state_name ?? '');
          setValue('district_name', existing.district_name ?? '');
          setValue('taluka_name', existing.taluka_name ?? '');
        } else {
          applyLocation(rows.length === 1 ? rows[0] : undefined);
        }
        if (!rows.length) setLookupError('No localities found for this PIN code.');
      } catch (error) {
        if (!controller.signal.aborted) setLookupError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) setLookupLoading(false);
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
    // Only a PIN change or explicit retry should trigger a fresh lookup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.pin_code, retry]);

  const changePincode = (raw: string) => {
    const pin = raw.replace(/[^0-9]/g, '').slice(0, 6);
    if (pin === (values.pin_code ?? '')) return;
    setValue('pin_code', pin);
    setLocations([]);
    setLookupPin('');
    setLookupError('');
    applyLocation(undefined);
  };

  // Fill the trust and locality dropdowns.
  const sections = useMemo(
    () =>
      SCHOOL_SECTIONS.map((section) => ({
        ...section,
        fields: section.fields.map((field): FieldDef => {
          switch (field.name) {
            case 'trust':
              return {
                ...field,
                loading: trusts.loading,
                options: (trusts.data?.trusts ?? []).map((t) => ({ value: String(t.id), label: t.name, description: t.registration_number })),
                hint: 'Trusts linked to schools, or created on the Trusts page.',
                onValueChange: (value) => {
                  const trust = trusts.data?.trusts.find((t) => String(t.id) === value);
                  if (trust) setValue('trust_name', trust.name);
                },
              };
            case 'location_id':
              return {
                ...field,
                loading: lookupLoading,
                disabled: lookupLoading || lookupPin !== values.pin_code || !locations.length,
                placeholder: 'Search and select locality',
                options: locations.map((loc) => ({ value: String(loc.id), label: loc.locality || loc.office_name || String(loc.id), description: [loc.office_name, loc.taluka_name, loc.district_name].filter(Boolean).join(' · ') })),
                onValueChange: (value) => applyLocation(locations.find((loc) => String(loc.id) === value)),
              };
            default:
              return field;
          }
        }),
      })),
    [trusts.data, trusts.loading, values.pin_code, lookupPin, lookupLoading, lookupError, locations, setValue],
  );

  // Show the server time "08:30:00" as "08:30" in the time inputs.
  useEffect(() => {
    for (const key of ['school_start_time', 'school_end_time']) {
      const v = values[key];
      if (v && /^\d{2}:\d{2}:\d{2}/.test(v)) setValue(key, v.slice(0, 5));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHeader
        title={school ? `Edit ${school.school_name}` : 'New school'}
        description={school ? 'Update the school profile.' : 'Create a school. Add its admin afterwards on the School admins page.'}
      />
      <form onSubmit={form.handleSubmit} noValidate className="space-y-5">
        {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader title={section.title} />
            <CardBody>
              {section.title === 'Location' && (
                <div className="mb-4 grid gap-x-4 sm:grid-cols-2">
                  <PincodeSearch value={values.pin_code ?? ''} onChange={changePincode} error={form.errors.pin_code}
                    hint={lookupLoading ? 'Looking up localities…' : lookupPin === values.pin_code && locations.length ? `${locations.length} localities found.` : undefined} />
                </div>
              )}
              <EntityFields fields={section.fields.filter((field) => field.name !== 'pin_code')} values={values} errors={form.errors} setValue={setValue} />
              {section.title === 'Location' && lookupError && <div className="mt-3"><Alert tone="danger">{lookupError}</Alert><Button variant="outline" onClick={() => setRetry((n) => n + 1)}>Retry PIN lookup</Button></div>}
            </CardBody>
          </Card>
        ))}
        <Card>
          <CardHeader title="Files" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <FormField label="School logo" hint="PNG or JPG, up to 5 MB.">
              <FileInput
                accept="image/*"
                value={files.school_logo}
                currentUrl={school?.school_logo_url ?? school?.school_logo}
                onChange={(file) => setFiles((f) => ({ ...f, school_logo: file }))}
                onError={(message) => toast.error('File not accepted', message)}
              />
            </FormField>
            <FormField label="Grant certificate" hint="Image, up to 5 MB.">
              <FileInput
                accept="image/*"
                value={files.grant_certificate}
                currentUrl={school?.grant_certificate_url ?? school?.grant_certificate}
                onChange={(file) => setFiles((f) => ({ ...f, grant_certificate: file }))}
                onError={(message) => toast.error('File not accepted', message)}
              />
            </FormField>
          </CardBody>
        </Card>
        {/* Save bar stays visible while scrolling the long form. */}
        <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <Button variant="outline" onClick={() => navigate(-1)} disabled={form.submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={lookupLoading || lookupPin !== values.pin_code || !locations.some((loc) => String(loc.id) === values.location_id)} loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
            {school ? 'Save changes' : 'Create school'}
          </Button>
        </div>
      </form>
    </>
  );
}

/** Server-backed autocomplete; a complete PIN still works without selecting a suggestion. */
function PincodeSearch({ value, onChange, error, hint }: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ prefix: string; pins: string[]; error: string } | null>(null);
  const [active, setActive] = useState(-1);
  const [retrySearch, setRetrySearch] = useState(0);
  const searching = open && /^[1-9][0-9]{0,4}$/.test(value);
  const current = result?.prefix === value ? result : null;
  const pins = current?.pins ?? [];
  const loading = searching && current === null;

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const rows = await mastersApi.searchPincodes(value, controller.signal);
        if (controller.signal.aborted) return;
        setResult({ prefix: value, pins: [...new Set(rows)].filter((pin) => /^[1-9][0-9]{5}$/.test(pin) && pin.startsWith(value)), error: '' });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ prefix: value, pins: [], error: errorMessage(error) });
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [value, searching, retrySearch]);

  const choose = (pin: string) => {
    onChange(pin);
    setOpen(false);
    setActive(-1);
    setResult(null);
  };

  return (
    <FormField label="PIN code" required error={error} hint={hint || 'Type a PIN code to search, or enter all six digits.'}>
      <div className="relative" onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <Input
          value={value}
          inputMode="numeric"
          maxLength={6}
          autoComplete="off"
          placeholder="Search PIN code"
          aria-label="PIN code"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={searching}
          aria-controls={searching ? listId : undefined}
          aria-activedescendant={searching && active >= 0 && pins[active] ? `${listId}-${active}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setResult(null);
            setActive(-1);
            setOpen(true);
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') { setOpen(false); setActive(-1); return; }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              if (pins.length) setActive((index) => event.key === 'ArrowDown' ? (index + 1) % pins.length : (index <= 0 ? pins.length - 1 : index - 1));
            }
            if (event.key === 'Enter' && searching) {
              event.preventDefault();
              if (active >= 0 && pins[active]) choose(pins[active]);
            }
          }}
        />
        {searching && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 rounded-lg border border-slate-200 bg-white shadow-lg">
            {loading && <p role="status" className="px-3 py-2 text-sm text-slate-500">Searching PIN codes…</p>}
            {current?.error && <div className="px-3 py-2 text-sm text-red-600">
              {current.error}
              <button type="button" className="ml-2 underline" onClick={() => { setResult(null); setRetrySearch((n) => n + 1); }}>Retry</button>
              <p className="mt-1 text-slate-500">You can still enter a complete six-digit PIN.</p>
            </div>}
            {!loading && !current?.error && !pins.length && <p role="status" className="px-3 py-2 text-sm text-slate-500">No matching PIN codes.</p>}
            <div id={listId} role="listbox" aria-label="Matching PIN codes" className="max-h-60 overflow-y-auto">
              {pins.map((pin, index) => (
                <button key={pin} id={`${listId}-${index}`} type="button" role="option" aria-selected={active === index}
                  className={`block w-full px-3 py-2 text-left text-sm hover:bg-slate-100 ${active === index ? 'bg-slate-100' : ''}`}
                  onMouseDown={(event) => event.preventDefault()} onMouseEnter={() => setActive(index)} onClick={() => choose(pin)}>
                  {pin}
                </button>
              ))}
            </div>
            {pins.length >= 30 && <p className="border-t px-3 py-2 text-xs text-slate-500">Type more digits to narrow the results.</p>}
          </div>
        )}
      </div>
    </FormField>
  );
}
