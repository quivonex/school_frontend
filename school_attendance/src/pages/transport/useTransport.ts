import { useMemo } from 'react';
import { transportApi, type Bus, type BusStop, type Driver, type Route } from '@/api/transport';
import { useAsync } from '@/hooks/useAsync';

/** Buses, drivers, routes and stops of a school, loaded together (all are complete lists). */
export function useTransport(schoolId: number) {
  const query = useAsync(async () => {
    const [buses, drivers, routes, stops] = await Promise.all([
      transportApi.buses(schoolId),
      transportApi.drivers(schoolId),
      transportApi.routes(schoolId),
      transportApi.stops(schoolId),
    ]);
    return { buses, drivers, routes, stops };
  }, [schoolId]);
  return useMemo(() => {
    const buses: Bus[] = query.data?.buses ?? [];
    const drivers: Driver[] = query.data?.drivers ?? [];
    const routes: Route[] = query.data?.routes ?? [];
    const stops: BusStop[] = query.data?.stops ?? [];
    return {
      ...query,
      buses,
      drivers,
      routes,
      stops,
      busLabel: (id: number | null | undefined) => buses.find((b) => b.id === id)?.bus_number ?? (id ? `Bus #${id}` : ''),
      busOptions: buses.map((b) => ({ value: String(b.id), label: b.bus_number, description: [b.vehicle_type, `${b.capacity} seats`].filter(Boolean).join(' · ') })),
      driversOf: (busId: number) => drivers.filter((d) => d.assigned_buses?.includes(busId)),
      routesOf: (busId: number) => routes.filter((r) => r.bus === busId),
      stopsOf: (routeId: number) => stops.filter((s) => s.route === routeId).sort((a, b) => a.stop_order - b.stop_order),
    };
  }, [query]);
}
