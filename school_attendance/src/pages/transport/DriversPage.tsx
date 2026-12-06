import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { transportApi, type Driver } from '@/api/transport';
import { Badge, Checkbox, FileInput, FormField } from '@/components/ui';
import { ConfirmIconButton, CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { BLOOD_GROUPS, GENDERS } from '@/hooks/useSchoolData';
import { formatDate } from '@/utils/format';
import { TransportTabs } from './TransportBits';
import { useTransport } from './useTransport';

export function DriversPage() {
  useDocumentTitle('Drivers');
  return <RequireSchool>{(schoolId) => <Drivers schoolId={schoolId} />}</RequireSchool>;
}

const PHONE_RE = /^\d{10,15}$/;

/**
 * Driver profiles (bus app). A driver may get a login here (username + password), which creates a
 * DRIVER account on the backend; there is no separate user management for drivers.
 * The driver is saved as JSON first (so the bus list is read correctly), then the photo, if any,
 * is uploaded on its own.
 */
function Drivers({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const t = useTransport(schoolId);
  const [buses, setBuses] = useState<number[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [current, setCurrent] = useState<Driver | null>(null);

  const save = async (row: Driver | null, v: Record<string, string>) => {
    // The backend's duplicate checks for phone and licence are commented out, so check here.
    const others = t.drivers.filter((d) => d.id !== row?.id);
    if (others.some((d) => d.phone.trim() === v.phone.trim())) throw new Error('Another driver already has this phone number.');
    if (others.some((d) => d.license_number.trim().toUpperCase() === v.license_number.trim().toUpperCase()))
      throw new Error('Another driver already has this licence number.');
    // driver_update only changes the vehicles when the list is not empty.
    if (row && row.assigned_buses?.length && buses.length === 0)
      throw new Error('The server cannot remove every vehicle from a driver. Keep at least one, or assign the other vehicles first.');
    const common = {
      school: schoolId,
      name: v.name.trim(),
      phone: v.phone.trim(),
      license_number: v.license_number.trim().toUpperCase(),
      alternate_contact: v.alternate_contact.trim() || null,
      gender: v.gender || null,
      blood_group: v.blood_group || null,
      joining_date: v.joining_date || null,
      pan_number: v.pan_number.trim().toUpperCase() || null,
      address: v.address.trim() || null,
      assigned_buses: buses,
      ...(v.username.trim() ? { username: v.username.trim() } : {}),
      ...(v.password ? { password: v.password } : {}),
    };
    const res = row ? await transportApi.updateDriver({ id: row.id, ...common }) : await transportApi.createDriver(common);
    const id = row?.id ?? res.data?.id;
    if (photo && id) await transportApi.uploadDriverPhoto(id, schoolId, photo);
    t.reload();
  };

  return (
    <CrudPage<Driver>
      title="Drivers"
      description="Driver profiles, licence details, assigned vehicles and app login."
      noun="driver"
      deps={[schoolId]}
      load={() => transportApi.drivers(schoolId)}
      rowKey={(d) => d.id}
      sort={(a, b) => a.name.localeCompare(b.name)}
      searchText={(d) => `${d.name} ${d.phone} ${d.license_number} ${d.username ?? ''}`}
      intro={<TransportTabs />}
      onOpenForm={(row) => {
        setCurrent(row);
        setBuses(row?.assigned_buses ?? []);
        setPhoto(null);
        setPhotoError(null);
      }}
      formChildren={
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <FormField label="Assigned vehicles" hint={current && current.assigned_buses?.length ? 'The backend keeps the old list if you untick all vehicles.' : undefined}>
            <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
              {t.buses.length === 0 ? (
                <p className="text-sm text-slate-500">No vehicles yet.</p>
              ) : (
                t.buses.map((b) => (
                  <Checkbox
                    key={b.id}
                    label={b.bus_number}
                    description={b.vehicle_type ?? undefined}
                    checked={buses.includes(b.id)}
                    onChange={(e) => setBuses((list) => (e.target.checked ? [...list, b.id] : list.filter((x) => x !== b.id)))}
                  />
                ))
              )}
            </div>
          </FormField>
          <FormField label="Profile photo" hint="Used to match the driver's attendance selfie." error={photoError ?? undefined}>
            <FileInput value={photo} onChange={setPhoto} accept="image/*" maxSizeMb={5} currentUrl={current?.profile_photo} onError={setPhotoError} />
          </FormField>
        </div>
      }
      columns={[
        { key: 'name', header: 'Driver', sortValue: (d) => d.name, render: (d) => <span className="font-medium text-slate-900">{d.name}</span> },
        { key: 'phone', header: 'Phone' },
        { key: 'license_number', header: 'Licence no.', hideOnMobile: true },
        { key: 'buses', header: 'Vehicles', render: (d) => (d.assigned_buses?.length ? d.assigned_buses.map((id) => t.busLabel(id)).join(', ') : <span className="text-amber-700">None</span>) },
        { key: 'login', header: 'App login', render: (d) => (d.user ? <Badge tone="success">{d.username || 'Yes'}</Badge> : <Badge>No login</Badge>) },
        { key: 'joining_date', header: 'Joined', hideOnMobile: true, render: (d) => (d.joining_date ? formatDate(d.joining_date) : '-') },
      ]}
      fields={(row) => [
        { name: 'name', label: 'Full name', required: true, maxLength: 100 },
        { name: 'phone', label: 'Mobile', required: true, inputMode: 'tel', check: (v) => (PHONE_RE.test(v.trim()) ? null : 'Enter 10 to 15 digits.') },
        { name: 'license_number', label: 'Driving licence no.', required: true, maxLength: 50, upper: true },
        { name: 'alternate_contact', label: 'Alternate contact', inputMode: 'tel', check: (v) => (!v.trim() || PHONE_RE.test(v.trim()) ? null : 'Enter 10 to 15 digits.') },
        { name: 'gender', label: 'Gender', type: 'select', options: GENDERS },
        { name: 'blood_group', label: 'Blood group', type: 'select', options: BLOOD_GROUPS },
        { name: 'joining_date', label: 'Joining date', type: 'date' },
        { name: 'pan_number', label: 'PAN', maxLength: 10, upper: true },
        { name: 'address', label: 'Address', type: 'textarea', wide: true },
        {
          name: 'username',
          label: row?.user ? 'Login username' : 'Login username (optional)',
          maxLength: 150,
          hint: row?.user ? undefined : 'Fill username and password to give the driver an app login.',
        },
        {
          name: 'password',
          label: row?.user ? 'New password (optional)' : 'Password',
          type: 'password',
          check: (v, all) => (!row?.user && all.username.trim() && !v ? 'Enter a password for the new login.' : !row?.user && v && !all.username.trim() ? 'Enter a username too.' : null),
        },
      ]}
      toValues={(d) => ({
        name: d?.name ?? '',
        phone: d?.phone ?? '',
        license_number: d?.license_number ?? '',
        alternate_contact: d?.alternate_contact ?? '',
        gender: d?.gender ?? '',
        blood_group: d?.blood_group ?? '',
        joining_date: d?.joining_date ?? '',
        pan_number: d?.pan_number ?? '',
        address: d?.address ?? '',
        username: d?.username ?? '',
        password: '',
      })}
      create={can('school_bus/driver_create/') ? (v) => save(null, v) : undefined}
      update={can('school_bus/driver_update/') ? (row, v) => save(row, v) : undefined}
      rowActions={(d, reload) =>
        can('school_bus/driver_delete/') && (
          <ConfirmIconButton
            label="Remove driver"
            icon={<Trash2 className="h-4 w-4" />}
            title="Remove this driver?"
            message={`${d.name} will be hidden from the driver list (soft delete).`}
            confirmLabel="Remove"
            success="Driver removed"
            action={() => transportApi.deleteDriver(d.id)}
            onDone={() => {
              reload();
              t.reload();
            }}
          />
        )
      }
    />
  );
}
