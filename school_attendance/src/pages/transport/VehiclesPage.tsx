import { useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { transportApi, type Bus } from '@/api/transport';
import { studentsApi } from '@/api/students';
import { Badge } from '@/components/ui';
import { ConfirmIconButton, CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { wholeNumber } from '@/utils/validators';
import { TransportTabs } from './TransportBits';
import { useTransport } from './useTransport';
import { DriverPortal } from './DriverPortal';
import { MyTransport } from './MyTransport';

export function TransportPage() {
  useDocumentTitle('Transport');
  const { role } = usePermissions();
  return <RequireSchool>{(schoolId) => (role === 'DRIVER' ? <DriverPortal schoolId={schoolId} /> : role === 'STUDENT' ? <MyTransport schoolId={schoolId} /> : <Vehicles schoolId={schoolId} />)}</RequireSchool>;
}

/** Buses of the school with drivers, routes and how many students are assigned (StudentProfile.bus). */
function Vehicles({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const t = useTransport(schoolId);
  const students = useAsync(async () => (can('student_prof/student_filter/') ? ((await studentsApi.filter({ school: schoolId, is_active: true })).data ?? []) : []), [schoolId]);
  const riders = useMemo(() => {
    const m = new Map<number, number>();
    for (const s of students.data ?? []) {
      const bus = Number(s.bus);
      if (bus) m.set(bus, (m.get(bus) ?? 0) + 1);
    }
    return m;
  }, [students.data]);

  return (
    <CrudPage<Bus>
      title="Transport"
      description="School vehicles with their drivers, routes and assigned students."
      noun="vehicle"
      deps={[schoolId]}
      load={() => transportApi.buses(schoolId)}
      rowKey={(b) => b.id}
      sort={(a, b) => a.bus_number.localeCompare(b.bus_number, 'en', { numeric: true })}
      searchText={(b) => `${b.bus_number} ${b.vehicle_type ?? ''} ${b.owner ?? ''} ${b.tranport_name ?? ''}`}
      intro={<TransportTabs />}
      columns={[
        { key: 'bus_number', header: 'Vehicle no.', sortValue: (b) => b.bus_number, render: (b) => <span className="font-medium text-slate-900">{b.bus_number}</span> },
        { key: 'vehicle_type', header: 'Type' },
        {
          key: 'capacity',
          header: 'Students / seats',
          align: 'center',
          render: (b) => {
            const n = riders.get(b.id) ?? 0;
            return <Badge tone={n > b.capacity ? 'danger' : n === b.capacity ? 'warning' : 'neutral'}>{students.loading ? `– / ${b.capacity}` : `${n} / ${b.capacity}`}</Badge>;
          },
        },
        { key: 'drivers', header: 'Drivers', render: (b) => t.driversOf(b.id).map((d) => d.name).join(', ') || <span className="text-amber-700">No driver</span> },
        { key: 'routes', header: 'Routes', hideOnMobile: true, render: (b) => t.routesOf(b.id).map((r) => r.route_name).join(', ') || <span className="text-slate-400">-</span> },
        { key: 'owner', header: 'Owner / operator', hideOnMobile: true, render: (b) => Array.from(new Set([b.owner, b.tranport_name].filter(Boolean))).join(' · ') || '-' },
      ]}
      fields={() => [
        { name: 'bus_number', label: 'Vehicle registration no.', required: true, maxLength: 20, upper: true },
        { name: 'vehicle_type', label: 'Vehicle type', placeholder: 'Bus, van…', maxLength: 200 },
        { name: 'capacity', label: 'Seating capacity', required: true, inputMode: 'numeric', validators: [wholeNumber], check: (v) => (Number(v) < 1 ? 'Must be at least 1.' : null) },
        { name: 'owner', label: 'Owner', maxLength: 200 },
        { name: 'tranport_name', label: 'Transport company', maxLength: 200 },
        { name: 'rcbook_no', label: 'RC book no.', maxLength: 200 },
        { name: 'insurance_no', label: 'Insurance no.', maxLength: 200 },
        { name: 'Chassis_no', label: 'Chassis no.', maxLength: 200 },
      ]}
      toValues={(b) => ({
        bus_number: b?.bus_number ?? '',
        vehicle_type: b?.vehicle_type ?? '',
        capacity: String(b?.capacity ?? 50),
        owner: b?.owner ?? '',
        tranport_name: b?.tranport_name ?? '',
        rcbook_no: b?.rcbook_no ?? '',
        insurance_no: b?.insurance_no ?? '',
        Chassis_no: b?.Chassis_no ?? '',
      })}
      create={
        can('school_bus/bus_create/')
          ? async (v) => {
              // The backend has no unique rule on the number, so the form checks the current list.
              if (t.buses.some((b) => b.bus_number.trim().toUpperCase() === v.bus_number.trim().toUpperCase())) throw new Error('A vehicle with this number already exists.');
              await transportApi.createBus({ school: schoolId, ...toBus(v) });
              t.reload();
            }
          : undefined
      }
      update={
        can('school_bus/bus_update/')
          ? async (row, v) => {
              if (t.buses.some((b) => b.id !== row.id && b.bus_number.trim().toUpperCase() === v.bus_number.trim().toUpperCase())) throw new Error('A vehicle with this number already exists.');
              await transportApi.updateBus({ id: row.id, school: schoolId, ...toBus(v) });
              t.reload();
            }
          : undefined
      }
      rowActions={(b, reload) =>
        can('school_bus/bus_delete/') && (
          <ConfirmIconButton
            label="Remove vehicle"
            icon={<Trash2 className="h-4 w-4" />}
            title="Remove this vehicle?"
            message={`${b.bus_number} will be hidden from transport lists (soft delete). Its routes stay until you remove them.`}
            confirmLabel="Remove"
            success="Vehicle removed"
            action={() => transportApi.deleteBus(b.id)}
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

function toBus(v: Record<string, string>) {
  return {
    bus_number: v.bus_number.trim().toUpperCase(),
    vehicle_type: v.vehicle_type.trim() || null,
    capacity: Number(v.capacity),
    owner: v.owner.trim() || null,
    tranport_name: v.tranport_name.trim() || null,
    rcbook_no: v.rcbook_no.trim() || null,
    insurance_no: v.insurance_no.trim() || null,
    Chassis_no: v.Chassis_no.trim() || null,
  };
}
