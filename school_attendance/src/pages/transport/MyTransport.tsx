import { useEffect, useState } from 'react';
import { Bus as BusIcon, ExternalLink, MapPin, RefreshCw } from 'lucide-react';
import { hhmmOf, mapLink, transportApi, type BusLocation } from '@/api/transport';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent } from '@/hooks/useAcademics';
import { formatDateTime } from '@/utils/format';

const REFRESH_MS = 30_000;

/**
 * A student's own transport: the vehicle on their profile (StudentProfile.bus), its active route
 * and stops, and the last position its driver shared. Students may read these endpoints
 * (bus_retrieve, route_retrieveAll, busstop_retrieveAll, buslocation_retrieve_busid). The backend
 * has no stop per student and no transport fee.
 */
export function MyTransport({ schoolId }: { schoolId: number }) {
  const me = useMyStudent();
  const raw = me.data?.bus;
  const busId = raw === null || raw === undefined || raw === '' ? null : Number(raw);
  const info = useAsync(async () => {
    if (!busId) return null;
    const [bus, routes, stops] = await Promise.all([transportApi.getBus(busId), transportApi.routes(schoolId), transportApi.stops(schoolId)]);
    const busRoutes = routes.filter((r) => r.bus === busId);
    return { bus, routes: busRoutes, stops: stops.filter((s) => busRoutes.some((r) => r.id === s.route)).sort((a, b) => a.stop_order - b.stop_order) };
  }, [busId, schoolId]);
  const [loc, setLoc] = useState<BusLocation | null | undefined>(undefined);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!busId) return;
    let stop = false;
    const load = () =>
      transportApi
        .liveLocation(busId)
        .catch(() => null)
        .then((l) => {
          if (!stop) setLoc(l);
        });
    load();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && load(), REFRESH_MS);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [busId, tick]);

  if (me.loading || info.loading) return <PageLoader />;
  if (me.error) return <ErrorState message={me.error} onRetry={me.reload} />;
  const at = loc?.updated_at ?? loc?.timestamp ?? null;
  const minutes = at ? Math.round((Date.now() - new Date(at).getTime()) / 60_000) : null;

  return (
    <>
      <PageHeader title="My transport" description="Your school vehicle, its route and where it was last seen." />
      {!busId ? (
        <Card>
          <EmptyState icon={<BusIcon className="h-6 w-6" />} title="No school transport" description="You are not assigned to a school vehicle. Ask the school office." />
        </Card>
      ) : info.error ? (
        <ErrorState message={info.error} onRetry={info.reload} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader icon={<BusIcon className="h-5 w-5" />} title={info.data?.bus?.bus_number ?? `Vehicle #${busId}`} description={info.data?.bus?.vehicle_type ?? undefined} />
            <CardBody className="space-y-4">
              {(info.data?.routes ?? []).length === 0 ? (
                <p className="text-sm text-slate-500">No route is set for this vehicle yet.</p>
              ) : (
                info.data?.routes.map((r) => (
                  <div key={r.id}>
                    <p className="font-medium text-slate-900">{r.route_name}</p>
                    <p className="text-xs text-slate-500">
                      Pick-up {hhmmOf(r.pickup_time) || '-'} · Drop {hhmmOf(r.drop_time) || '-'}
                    </p>
                    <ol className="mt-2 space-y-1 text-sm text-slate-700">
                      {info.data?.stops
                        .filter((s) => s.route === r.id)
                        .map((s) => (
                          <li key={s.id} className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700">{s.stop_order}</span>
                            {s.name}
                          </li>
                        ))}
                    </ol>
                  </div>
                ))
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader
              icon={<MapPin className="h-5 w-5" />}
              title="Last known position"
              actions={
                <Button size="sm" variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => setTick((n) => n + 1)}>
                  Refresh
                </Button>
              }
            />
            <CardBody>
              {loc === undefined ? (
                <p className="text-sm text-slate-500">Checking…</p>
              ) : !loc ? (
                <p className="text-sm text-slate-500">The driver has not shared a position yet.</p>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-700">{at ? formatDateTime(at) : '-'}</p>
                    {minutes !== null && <p className="text-xs text-slate-500">{minutes < 1 ? 'just now' : `${minutes} min ago`}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    {minutes !== null && minutes <= 10 ? <Badge tone="success">Live</Badge> : <Badge tone="warning">Not live</Badge>}
                    <a href={mapLink(loc.latitude, loc.longitude)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
                      Map <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </>
  );
}
