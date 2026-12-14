import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Input } from '@/components/ui/Input';
import { MapPin, Plus, Save } from 'lucide-react';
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
import { ManualLocationDialog, SchoolMapDialog } from './SchoolLocationDialogs';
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
  const { user } = useAuth();
  const [manualOpen, setManualOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const closeManual = useCallback(() => setManualOpen(false), []);
  const closeMap = useCallback(() => setMapOpen(false), []);
  const toast = useToast();
  const { reloadSchools } = useSchool();
  const [locations, setLocations] = useState<PincodeLocation[]>([]);
  const [offset, setOffset] = useState(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [lookupPin, setLookupPin] = useState('');
  const [localityOpenRequest, setLocalityOpenRequest] = useState(0);
  const [localityQuery, setLocalityQuery] = useState('');
  const [resultQuery, setResultQuery] = useState('');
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
  const pinValue = values.pin_code ?? '';
  const partialPin = pinValue.length < 6;
  const searchQuery = partialPin ? localityQuery.trim() : '';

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
    if (offset === 0) {
      setLocations([]);
      setLookupPin('');
      setNextOffset(null);
    }
    setLookupError('');
    if (pin ? !/^[1-9]\d{1,5}$/.test(pin) : searchQuery.length < 2) {
      setLookupLoading(false);
      return () => controller.abort();
    }
    setLookupLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const { rows, nextOffset: next } = await mastersApi.lookupPincodePage(pin, controller.signal, searchQuery, offset);
        if (controller.signal.aborted) return;
        setNextOffset(next);
        setLocations((previous) => offset === 0 ? rows : [...previous, ...rows.filter((row) => !previous.some((old) => old.id === row.id))]);
        setLookupPin(pin);
        setResultQuery(searchQuery);
        if (offset > 0) return;
        const existing = rows.find((loc) => String(loc.id) === values.location_id);
        if (existing) {
          setValue('country', existing.country ?? '');
          setValue('state_name', existing.state_name ?? '');
          setValue('district_name', existing.district_name ?? '');
          setValue('taluka_name', existing.taluka_name ?? '');
        } else {
          const single = pin.length === 6 && rows.length === 1 ? rows[0] : undefined;
          applyLocation(single);
          if (single && localityOpenRequest > 0) setMapOpen(true);
        }
        if (!rows.length && pin.length === 6) setLookupError('No localities found for this PIN code.');
      } catch (error) {
        if (!controller.signal.aborted) setLookupError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) setLookupLoading(false);
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
    // Search by PIN prefix and (for partial PINs) locality text; full PIN retains exact lookup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.pin_code, searchQuery, retry, offset]);

  const changePincode = (raw: string) => {
    const pin = raw.replace(/[^0-9]/g, '').slice(0, 6);
    if (pin === (values.pin_code ?? '')) return;
    setValue('pin_code', pin);
    setLocalityOpenRequest((n) => n + 1);
    setOffset(0);
    setNextOffset(null);
    setLocalityQuery('');
    setResultQuery('');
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
                disabled: false,
                placeholder: lookupLoading ? 'Loading localities…' : 'Search and select locality',
                emptyText: !pinValue && searchQuery.length < 2 ? 'Type at least 2 characters of a locality name.' : lookupError || 'No matching localities.',
                hint: partialPin ? 'Search by village name or PIN prefix. Load more to see additional matches.' : 'Filter within this PIN, or use Search all localities to search across PINs.',
                onSearchChange: partialPin ? (query) => { setOffset(0); setNextOffset(null); setLocalityQuery(query); } : undefined,
                onLoadMore: nextOffset !== null && lookupPin === pinValue && resultQuery === searchQuery ? () => setOffset(nextOffset) : undefined,
                openRequest: localityOpenRequest,
                autoOpen: /^[1-9]\d{1,5}$/.test(values.pin_code ?? '') && !lookupLoading && lookupPin === pinValue && resultQuery === searchQuery && locations.length > 0 && !values.location_id,
                options: lookupPin === pinValue && resultQuery === searchQuery ? locations.map((loc) => ({ value: String(loc.id), label: loc.locality || loc.office_name || String(loc.id), description: [loc.pincode, loc.office_name, loc.taluka_name, loc.district_name].filter(Boolean).join(' · ') })) : [],
                onValueChange: (value) => {
                  const loc = locations.find((item) => String(item.id) === value);
                  if (loc && lookupPin === pinValue && resultQuery === searchQuery) {
                    setValue('pin_code', loc.pincode);
                    setOffset(0);
                    setNextOffset(null);
                    setLocalityQuery('');
                    if (String(loc.id) !== values.location_id) applyLocation(loc);
                    setMapOpen(true);
                  } else {
                    applyLocation(undefined);
                  }
                },
              };
            default:
              return field;
          }
        }),
      })),
    [trusts.data, trusts.loading, values.pin_code, values.location_id, pinValue, lookupPin, lookupLoading, lookupError, locations, partialPin, resultQuery, searchQuery, localityOpenRequest, nextOffset, setValue],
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
                  <FormField label="PIN code" required error={form.errors.pin_code} hint={lookupLoading ? 'Looking up localities…' : lookupPin === values.pin_code && locations.length ? `${locations.length} localities found.` : 'Enter at least 2 PIN digits, or search by locality name.'}>
                    <Input value={values.pin_code ?? ''} onChange={(event) => changePincode(event.target.value)} inputMode="numeric" maxLength={6} autoComplete="off" placeholder="Enter PIN code" />
                  </FormField>
                </div>
              )}
              <EntityFields fields={section.fields.filter((field) => field.name !== 'pin_code')} values={values} errors={form.errors} setValue={setValue} />
              {section.title === 'Location' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {pinValue && <Button variant="outline" onClick={() => changePincode('')}>Search all localities</Button>}
                  {user?.role === 'SUPERADMIN' && <Button variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setManualOpen(true)}>Add missing location</Button>}
                  <Button variant="outline" leftIcon={<MapPin className="h-4 w-4" />} onClick={() => setMapOpen(true)}>Select exact location on map</Button>
                </div>
              )}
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
      {manualOpen && <ManualLocationDialog onClose={closeManual} initialPin={pinValue} initialLocality={localityQuery} initialState={values.state_name ?? ''} initialDistrict={values.district_name ?? ''} initialTaluka={values.taluka_name ?? ''} onSaved={(loc) => {
        setValue('pin_code', loc.pincode);
        setOffset(0);
        setNextOffset(null);
        setLocalityQuery('');
        setResultQuery('');
        setLookupError('');
        applyLocation(loc);
        setRetry((n) => n + 1);
        setManualOpen(false);
        setMapOpen(true);
      }} />}
      {mapOpen && <SchoolMapDialog onClose={closeMap} latitude={values.latitude ?? ''} longitude={values.longitude ?? ''} onSelect={(lat, lng) => {
        setValue('latitude', lat);
        setValue('longitude', lng);
        setMapOpen(false);
      }} />}
    </>
  );
}
