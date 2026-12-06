import { useEffect, useState } from 'react';
import { ExternalLink, MapPin, RefreshCw } from 'lucide-react';
import { mapLink, transportApi, type BusLocation } from '@/api/transport';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { TransportTabs } from './TransportBits';
import { useTransport } from './useTransport';

export function LiveLocationPage() {
  useDocumentTitle('Bus location');
  return <RequireSchool>{(schoolId) => <Live schoolId={schoolId} />}</RequireSchool>;
}

const REFRESH_MS = 20_000;
/** A position older than this is shown as "not live". */
const STALE_MIN = 10;

/**
 * Last position sent by each vehicle (buslocation_retrieve_busid). Positions come only from the
 * driver app / driver portal; this page polls every 20 seconds and never invents a position.
 * There is no map library, so each position opens in OpenStreetMap.
 */
function Live({ schoolId }: { schoolId: number }) {
  const t = useTransport(schoolId);
  const [locations, setLocations] = useState<Record<number, BusLocation | null>>({});
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [tick, setTick] = useState(0);
  const busIds = t.buses.map((b) => b.id).join(',');

  useEffect(() => {
    if (!busIds) return;
    let stop = false;
    const load = async () => {
      const ids = busIds.split(',').map(Number);
      const found = await Promise.all(ids.map((id) => transportApi.liveLocation(id).catch(() => null)));
      if (stop) return;
      setLocations(Object.fromEntries(ids.map((id, i) => [id, found[i]])));
      setCheckedAt(new Date());
    };
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [busIds, tick]);

  return (
    <>
      <PageHeader
        title="Bus location"
        description="Last position sent by each vehicle's driver. Refreshes every 20 seconds."
        actions={
          <Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => setTick((n) => n + 1)}>
            Refresh
          </Button>
        }
      />
      <TransportTabs />
      {t.loading ? (
        <PageLoader />
      ) : t.error ? (
        <ErrorState message={t.error} onRetry={t.reload} />
      ) : t.buses.length === 0 ? (
        <Card>
          <EmptyState icon={<MapPin className="h-6 w-6" />} title="No vehicles" />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {t.buses.map((b) => {
              const loc = locations[b.id];
              const at = loc?.updated_at ?? loc?.timestamp ?? null;
              const minutes = at ? Math.round((Date.now() - new Date(at).getTime()) / 60_000) : null;
              const live = minutes !== null && minutes <= STALE_MIN;
              return (
                <Card key={b.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{b.bus_number}</p>
                      <p className="text-xs text-slate-500">{t.routesOf(b.id).map((r) => r.route_name).join(', ') || 'No route'}</p>
                      <p className="text-xs text-slate-500">{t.driversOf(b.id).map((d) => d.name).join(', ') || 'No driver'}</p>
                    </div>
                    {loc === undefined ? <Badge>Checking…</Badge> : !loc ? <Badge>No position</Badge> : live ? <Badge tone="success">Live</Badge> : <Badge tone="warning">Not live</Badge>}
                  </div>
                  {loc && (
                    <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                      <span className="text-slate-600">
                        {at ? formatDateTime(at) : '-'}
                        {minutes !== null && <span className="text-slate-400"> · {minutes < 1 ? 'just now' : `${minutes} min ago`}</span>}
                      </span>
                      <a href={mapLink(loc.latitude, loc.longitude)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary-600 hover:underline">
                        Map <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
          {checkedAt && <p className="mt-3 text-xs text-slate-400">Checked at {checkedAt.toLocaleTimeString('en-IN')}</p>}
        </>
      )}
    </>
  );
}
