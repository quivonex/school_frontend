import { useState } from 'react';
import { ExternalLink, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { hhmmOf, mapLink, timesOverlap, transportApi, type BusStop, type Route } from '@/api/transport';
import { Badge, Button, EmptyState, IconButton, Modal, useToast } from '@/components/ui';
import { ConfirmIconButton, CrudPage } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { wholeNumber } from '@/utils/validators';
import { readLocation } from '../attendance/devicePermissions';
import { TransportTabs } from './TransportBits';
import { useTransport } from './useTransport';

export function RoutesPage() {
  useDocumentTitle('Routes');
  return <RequireSchool>{(schoolId) => <Routes schoolId={schoolId} />}</RequireSchool>;
}

const time12 = (t: string | null) => {
  if (!t) return '-';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/**
 * Routes: a name, one vehicle, a pickup time and a drop time. The backend refuses a route whose
 * times overlap another active route of the same vehicle; the form warns before sending.
 */
function Routes({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const t = useTransport(schoolId);
  const [stopsOf, setStopsOf] = useState<Route | null>(null);

  const overlapFor = (row: Route | null, v: Record<string, string>) => {
    const other = t.routes.find((r) => r.id !== row?.id && r.bus === Number(v.bus) && timesOverlap(v.pickup_time, v.drop_time, hhmmOf(r.pickup_time), hhmmOf(r.drop_time)));
    return other ? `This vehicle already runs "${other.route_name}" at overlapping times.` : null;
  };

  return (
    <>
      <CrudPage<Route>
        title="Routes & stops"
        description="Each route has one vehicle, a pickup and a drop time, and an ordered list of stops."
        noun="route"
        deps={[schoolId]}
        load={() => transportApi.routes(schoolId)}
        rowKey={(r) => r.id}
        sort={(a, b) => a.route_name.localeCompare(b.route_name)}
        searchText={(r) => `${r.route_name} ${t.busLabel(r.bus)}`}
        intro={<TransportTabs />}
        columns={[
          { key: 'route_name', header: 'Route', sortValue: (r) => r.route_name, render: (r) => <span className="font-medium text-slate-900">{r.route_name}</span> },
          { key: 'bus', header: 'Vehicle', render: (r) => t.busLabel(r.bus) },
          { key: 'driver', header: 'Driver', render: (r) => t.driversOf(r.bus).map((d) => d.name).join(', ') || <span className="text-amber-700">No driver</span> },
          { key: 'pickup_time', header: 'Pickup', render: (r) => time12(r.pickup_time) },
          { key: 'drop_time', header: 'Drop', render: (r) => time12(r.drop_time) },
          {
            key: 'stops',
            header: 'Stops',
            align: 'center',
            render: (r) => (
              <Button size="sm" variant="ghost" leftIcon={<MapPin className="h-4 w-4" />} onClick={() => setStopsOf(r)}>
                {t.stopsOf(r.id).length}
              </Button>
            ),
          },
        ]}
        fields={(row) => (v) => [
          { name: 'route_name', label: 'Route name', required: true, maxLength: 100, wide: true },
          { name: 'bus', label: 'Vehicle', type: 'combobox', required: true, options: t.busOptions, wide: true, hint: overlapFor(row, v) ?? undefined },
          { name: 'pickup_time', label: 'Pickup time', type: 'time', required: true },
          { name: 'drop_time', label: 'Drop time', type: 'time', required: true, check: (d, all) => (all.pickup_time && d && d <= all.pickup_time ? 'The drop time must be after the pickup time.' : null) },
        ]}
        toValues={(r) => ({ route_name: r?.route_name ?? '', bus: r ? String(r.bus) : '', pickup_time: hhmmOf(r?.pickup_time), drop_time: hhmmOf(r?.drop_time) })}
        create={
          can('school_bus/route_create/')
            ? async (v) => {
                const clash = overlapFor(null, v);
                if (clash) throw new Error(clash);
                await transportApi.createRoute({ school: schoolId, route_name: v.route_name.trim(), bus: Number(v.bus), pickup_time: v.pickup_time, drop_time: v.drop_time });
                t.reload();
              }
            : undefined
        }
        update={
          can('school_bus/route_update/')
            ? async (row, v) => {
                await transportApi.updateRoute({ id: row.id, school: schoolId, route_name: v.route_name.trim(), bus: Number(v.bus), pickup_time: v.pickup_time, drop_time: v.drop_time });
                t.reload();
              }
            : undefined
        }
        rowActions={(r, reload) =>
          can('school_bus/route_delete/') && (
            <ConfirmIconButton
              label="Remove route"
              icon={<Trash2 className="h-4 w-4" />}
              title="Remove this route?"
              message={`${r.route_name} will be hidden (soft delete).`}
              confirmLabel="Remove"
              success="Route removed"
              action={() => transportApi.deleteRoute(r.id)}
              onDone={() => {
                reload();
                t.reload();
              }}
            />
          )
        }
      />
      <StopsModal route={stopsOf} schoolId={schoolId} stops={stopsOf ? t.stopsOf(stopsOf.id) : []} onClose={() => setStopsOf(null)} onChanged={t.reload} />
    </>
  );
}

const LAT = (v: string) => (v.trim() && Number.isFinite(Number(v)) && Math.abs(Number(v)) <= 90 ? null : 'Enter a latitude between -90 and 90.');
const LNG = (v: string) => (v.trim() && Number.isFinite(Number(v)) && Math.abs(Number(v)) <= 180 ? null : 'Enter a longitude between -180 and 180.');

function StopsModal({ route, schoolId, stops, onClose, onChanged }: { route: Route | null; schoolId: number; stops: BusStop[]; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [editing, setEditing] = useState<BusStop | 'new' | null>(null);
  const [locating, setLocating] = useState(false);
  const current = editing && editing !== 'new' ? editing : null;
  const nextOrder = stops.reduce((m, s) => Math.max(m, s.stop_order), 0) + 1;

  return (
    <Modal open={route !== null} onClose={onClose} title={route ? `Stops · ${route.route_name}` : ''} description="In pickup order. Positions are used by the mobile apps." size="lg">
      <div className="space-y-3">
        {stops.length === 0 ? (
          <EmptyState icon={<MapPin className="h-6 w-6" />} title="No stops yet" />
        ) : (
          <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {stops.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                <Badge tone="primary">{s.stop_order}</Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{s.name}</p>
                  <a href={mapLink(s.latitude, s.longitude)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary-600 hover:underline">
                    {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                {can('school_bus/busstop_update/') && <IconButton label="Edit stop" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(s)} />}
                {can('school_bus/busstop_delete/') && (
                  <ConfirmIconButton
                    label="Remove stop"
                    icon={<Trash2 className="h-4 w-4" />}
                    title="Remove this stop?"
                    message={`${s.name} will be removed from the route.`}
                    confirmLabel="Remove"
                    success="Stop removed"
                    action={() => transportApi.deleteStop(s.id)}
                    onDone={onChanged}
                  />
                )}
              </li>
            ))}
          </ol>
        )}
        {can('school_bus/busstop_create/') && (
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
            Add stop
          </Button>
        )}
      </div>
      <EntityFormModal
        open={editing !== null && route !== null}
        title={current ? 'Edit stop' : 'Add stop'}
        size="md"
        initialValues={{
          name: current?.name ?? '',
          stop_order: String(current?.stop_order ?? nextOrder),
          latitude: current ? String(current.latitude) : '',
          longitude: current ? String(current.longitude) : '',
          locate: 'false',
        }}
        fields={(v, setValue) => [
          { name: 'name', label: 'Stop name', required: true, maxLength: 100, wide: true },
          {
            name: 'stop_order',
            label: 'Order',
            required: true,
            inputMode: 'numeric',
            validators: [wholeNumber],
            check: (o) => (stops.some((s) => s.id !== current?.id && s.stop_order === Number(o)) ? 'Another stop has this number.' : null),
          },
          { name: 'latitude', label: 'Latitude', required: true, inputMode: 'decimal', check: LAT, hint: v.latitude ? undefined : 'Or use the button below.' },
          { name: 'longitude', label: 'Longitude', required: true, inputMode: 'decimal', check: LNG },
          {
            name: 'locate',
            label: locating ? 'Reading your location…' : 'Use my current location for this stop',
            type: 'checkbox',
            wide: true,
            disabled: locating,
            onValueChange: async (checked) => {
              if (checked !== 'true') return;
              setLocating(true);
              try {
                const text = await readLocation();
                const [lat, lng] = text.split(' ')[0].split(',');
                setValue('latitude', lat);
                setValue('longitude', lng);
              } catch (err) {
                toast.warning('Location not available', (err as Error).message);
              } finally {
                setLocating(false);
                setValue('locate', 'false');
              }
            },
          },
        ]}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          if (!route) return;
          const payload = { school: schoolId, route: route.id, name: v.name.trim(), stop_order: Number(v.stop_order), latitude: Number(v.latitude), longitude: Number(v.longitude) };
          if (current) await transportApi.updateStop({ id: current.id, ...payload });
          else await transportApi.createStop(payload);
          toast.success(current ? 'Stop updated' : 'Stop added');
          setEditing(null);
          onChanged();
        }}
      />
    </Modal>
  );
}
