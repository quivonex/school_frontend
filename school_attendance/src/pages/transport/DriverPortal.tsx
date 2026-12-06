import { useEffect, useRef, useState } from 'react';
import { Bus as BusIcon, Clock, ExternalLink, LogIn, LogOut, MapPin, Navigation, Square } from 'lucide-react';
import { mapLink, transportApi } from '@/api/transport';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, Input, PageHeader, PageLoader, useToast } from '@/components/ui';
import { useAuth } from '@/auth/useAuth';
import { useAsync } from '@/hooks/useAsync';
import { formatDate } from '@/utils/format';
import { clock12, recordStatus, thisMonth, todayIso } from '../attendance/attendanceCodes';
import { locationErrorMessage } from '../attendance/devicePermissions';
import { SelfieModal } from '../attendance/SelfieModal';

/** Seconds between two positions sent while sharing (the backend keeps one row per bus). */
const SEND_EVERY_MS = 15_000;

/**
 * Portal for a DRIVER login: own profile, assigned vehicles with route and stops, today's
 * attendance (selfie), location sharing and attendance history. The backend gives drivers no
 * student list, so assigned students are not shown.
 */
export function DriverPortal({ schoolId }: { schoolId: number }) {
  const { user } = useAuth();
  const driverId = user?.profile_id ?? null;
  // Drivers may read routes and stops, but not the school's bus or driver lists.
  const network = useAsync(async () => {
    const [routes, stops] = await Promise.all([transportApi.routes(schoolId), transportApi.stops(schoolId)]);
    return { routes, stops };
  }, [schoolId]);
  const today = todayIso();
  const profile = useAsync(async () => (driverId ? transportApi.getDriver(driverId) : null), [driverId]);
  const buses = useAsync(async () => (driverId ? transportApi.driverBuses(driverId) : []), [driverId]);
  const day = useAsync(async () => (driverId ? transportApi.attendanceDay(driverId, today) : null), [driverId, today]);
  const [month, setMonth] = useState(thisMonth());
  const history = useAsync(async () => (driverId ? transportApi.attendanceMonth(driverId, month) : []), [driverId, month]);
  const [mode, setMode] = useState<'in' | 'out' | null>(null);
  const toast = useToast();

  if (!driverId) return <Alert tone="warning">Your login is not linked to a driver profile.</Alert>;
  if (profile.loading || buses.loading) return <PageLoader />;
  if (profile.error) return <ErrorState message={profile.error} onRetry={profile.reload} />;
  const r = day.data;

  return (
    <>
      <PageHeader title={`Hello, ${profile.data?.name ?? 'driver'}`} description="Your vehicle, route, attendance and location sharing." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon={<Clock className="h-5 w-5" />}
            title="Today's attendance"
            description={formatDate(today)}
            actions={!r?.in_time ? <Badge tone="danger">Not checked in</Badge> : r.out_time ? <Badge tone="success">Present</Badge> : <Badge tone="warning">Checked in</Badge>}
          />
          <CardBody className="space-y-3">
            <p className="text-sm text-slate-600">
              In: <strong>{r?.in_time ?? '-'}</strong> · Out: <strong>{r?.out_time ?? '-'}</strong>
            </p>
            {!r?.in_time && (
              <Button leftIcon={<LogIn className="h-4 w-4" />} onClick={() => setMode('in')}>
                Check in
              </Button>
            )}
            {r?.in_time && !r.out_time && (
              <Button leftIcon={<LogOut className="h-4 w-4" />} onClick={() => setMode('out')}>
                Check out
              </Button>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<BusIcon className="h-5 w-5" />} title="My vehicles" />
          {(buses.data ?? []).length === 0 ? (
            <EmptyState title="No vehicle assigned" description="Ask the school office to assign you a vehicle." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {(buses.data ?? []).map((b) => {
                const route = network.data?.routes.find((x) => x.id === b.route_id);
                const stops = b.route_id ? (network.data?.stops ?? []).filter((s) => s.route === b.route_id).sort((x, y) => x.stop_order - y.stop_order) : [];
                return (
                  <li key={b.id} className="space-y-2 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{b.bus_number}</p>
                      <Badge tone="primary">{b.route_name ?? 'No route'}</Badge>
                    </div>
                    {route && (
                      <p className="text-xs text-slate-500">
                        Pickup {route.pickup_time?.slice(0, 5) ?? '-'} · Drop {route.drop_time?.slice(0, 5) ?? '-'}
                      </p>
                    )}
                    {stops.length > 0 && (
                      <ol className="space-y-1 text-sm">
                        {stops.map((s) => (
                          <li key={s.id} className="flex items-center gap-2">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary-50 text-[11px] font-semibold text-primary-700">{s.stop_order}</span>
                            <span className="flex-1 truncate">{s.name}</span>
                            <a href={mapLink(s.latitude, s.longitude)} target="_blank" rel="noreferrer" className="text-primary-600" aria-label={`Open ${s.name} on the map`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </li>
                        ))}
                      </ol>
                    )}
                    <ShareLocation busId={b.id} busNumber={b.bus_number} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title="Attendance history" actions={<Input type="month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} aria-label="Month" className="w-40" />} />
        {history.loading ? (
          <PageLoader />
        ) : (history.data ?? []).length === 0 ? (
          <EmptyState title="No records this month" />
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {(history.data ?? [])
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((h) => (
                <li key={h.id} className="flex items-center justify-between px-5 py-2.5">
                  <span className="font-medium text-slate-900">{formatDate(h.date)}</span>
                  <span className="text-slate-600">
                    {h.in_time ?? '-'} → {h.out_time ?? '-'}
                  </span>
                  {recordStatus(h) === 'present' ? <Badge tone="success">Present</Badge> : <Badge tone="warning">In only</Badge>}
                </li>
              ))}
          </ul>
        )}
      </Card>
      <SelfieModal
        mode={mode}
        onClose={() => setMode(null)}
        submit={async (photo, location) => {
          const res =
            mode === 'in'
              ? await transportApi.checkIn({ date: todayIso(), photo, ...(location ? { location } : {}) })
              : await transportApi.checkOut({ date: todayIso(), out_photo: photo, out_time: clock12() });
          toast.success(mode === 'in' ? 'Checked in' : 'Checked out', res.message);
        }}
        onDone={() => {
          setMode(null);
          day.reload();
          history.reload();
        }}
      />
    </>
  );
}

/**
 * Sends this device's real GPS position for the bus while the page is open and sharing is on.
 * Location permission is asked only when the driver starts sharing.
 */
function ShareLocation({ busId, busNumber }: { busId: number; busNumber: string }) {
  const toast = useToast();
  const [sharing, setSharing] = useState(false);
  const [lastSent, setLastSent] = useState<{ at: Date; lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const watchRef = useRef<number | null>(null);
  const lastSendRef = useRef(0);

  useEffect(
    () => () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    },
    [],
  );

  const stop = () => {
    if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    setSharing(false);
  };

  const start = () => {
    if (!navigator.geolocation) {
      setError('This browser cannot share a location.');
      return;
    }
    setError(null);
    setSharing(true);
    lastSendRef.current = 0;
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        if (now - lastSendRef.current < SEND_EVERY_MS) return;
        lastSendRef.current = now;
        const { latitude, longitude } = pos.coords;
        try {
          await transportApi.sendLocation(busId, Number(latitude.toFixed(6)), Number(longitude.toFixed(6)));
          setLastSent({ at: new Date(), lat: latitude, lng: longitude });
        } catch (err) {
          setError(errorMessage(err));
        }
      },
      (err) => {
        setError(locationErrorMessage(err));
        toast.warning(`Location sharing stopped for ${busNumber}`);
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 },
    );
  };

  return (
    <div className="rounded-lg bg-slate-50 p-3">
      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          {sharing ? (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <Navigation className="h-3.5 w-3.5" /> Sharing location
              {lastSent ? ` · sent ${lastSent.at.toLocaleTimeString('en-IN')}` : ' · waiting for GPS…'}
            </span>
          ) : (
            'Share this phone’s location so the school can see the bus.'
          )}
        </p>
        {sharing ? (
          <Button size="sm" variant="outline" leftIcon={<Square className="h-4 w-4" />} onClick={stop}>
            Stop
          </Button>
        ) : (
          <Button size="sm" leftIcon={<MapPin className="h-4 w-4" />} onClick={start}>
            Share location
          </Button>
        )}
      </div>
    </div>
  );
}
