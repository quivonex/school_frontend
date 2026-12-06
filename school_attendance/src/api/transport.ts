/**
 * bus app (school_bus/): buses, drivers, routes, bus stops, bus location and driver attendance.
 *
 * Notes from bus/views.py, models.py and serializers.py:
 * - Every list / create / update call is POST with JSON, except driver photos and the driver
 *   attendance selfies (multipart).
 * - driver_create / driver_update read `assigned_buses` as a list. In a multipart form the
 *   backend reads only one value (and splits it into digits), so drivers are saved as JSON and
 *   the photo is sent in a second, photo-only multipart update.
 * - driver_update always sets driver.school from the request, so `school` must be sent.
 * - Students are linked to one bus (StudentProfile.bus); there is no route, stop or fee per student.
 * - bus location: one row per bus, created or updated by the driver app (or this web page) with
 *   latitude / longitude; buslocation_retrieve_busid returns the latest one.
 */
import { api } from './client';
import { listOrEmpty } from './lists';
import type { Filters } from './schools';

export interface Bus {
  id: number;
  school: number;
  bus_number: string;
  vehicle_type: string | null;
  capacity: number;
  owner: string | null;
  tranport_name: string | null;
  rcbook_no: string | null;
  insurance_no: string | null;
  Chassis_no: string | null;
  is_active: boolean;
  created_at: string | null;
}

export interface Driver {
  id: number;
  school: number | null;
  name: string;
  phone: string;
  alternate_contact: string | null;
  gender: string | null;
  blood_group: string | null;
  joining_date: string | null;
  pan_number: string | null;
  profile_photo: string | null;
  aadhar_card_number: string | null;
  address: string | null;
  license_number: string;
  user: number | null;
  username?: string | null;
  assigned_buses: number[];
  is_active: boolean;
}

export interface Route {
  id: number;
  school: number | null;
  route_name: string;
  bus: number;
  pickup_time: string | null;
  drop_time: string | null;
  is_active: boolean;
}

export interface BusStop {
  id: number;
  school: number | null;
  name: string;
  latitude: number;
  longitude: number;
  route: number;
  stop_order: number;
  is_active: boolean;
}

export interface BusLocation {
  id: number;
  bus: number;
  latitude: number;
  longitude: number;
  timestamp: string;
  updated_at: string | null;
  is_active: boolean;
}

export interface DriverAttendance {
  id: number;
  user: number;
  date: string;
  in_time: string | null;
  out_time: string | null;
  location: string | null;
}

/** driver_buses reply row. */
export interface DriverBus {
  id: number;
  bus_number: string;
  route_id: number | null;
  route_name: string | null;
}

export type BusInput = Partial<Omit<Bus, 'id' | 'is_active' | 'created_at'>> & { school: number; bus_number: string; capacity: number };
export type DriverInput = Partial<Omit<Driver, 'id' | 'is_active' | 'profile_photo' | 'user'>> & {
  school: number;
  name: string;
  phone: string;
  license_number: string;
  assigned_buses: number[];
  password?: string;
};

export const transportApi = {
  // ---- buses
  buses: (school: number) => listOrEmpty<Bus>('school_bus/bus_retrieveAll_by_school/', { school_id: school }),
  createBus: (payload: BusInput) => api.post<Bus>('school_bus/bus_create/', payload),
  updateBus: (payload: Partial<BusInput> & { id: number }) => api.post<Bus>('school_bus/bus_update/', payload),
  deleteBus: (id: number) => api.post('school_bus/bus_delete/', { bus_id: id }),
  getBus: async (id: number) => (await api.post<Bus>('school_bus/bus_retrieve/', { id })).data,

  // ---- drivers
  drivers: (school: number) => listOrEmpty<Driver>('school_bus/driver_retrieveAll_by_school/', { school_id: school }),
  getDriver: async (id: number) => (await api.post<Driver>('school_bus/driver_retrieve/', { id })).data,
  createDriver: (payload: DriverInput) => api.post<Driver>('school_bus/driver_create/', payload),
  updateDriver: (payload: Partial<DriverInput> & { id: number; school: number }) => api.post<Driver>('school_bus/driver_update/', payload),
  /** Photo only (multipart). assigned_buses is not sent, so the backend keeps the buses. */
  uploadDriverPhoto: (id: number, school: number, photo: File) => api.upload<Driver>('school_bus/driver_update/', { id, school, profile_photo: photo }),
  deleteDriver: (id: number) => api.post('school_bus/driver_delete/', { id }),
  /** Buses of a driver with their active route; 404 when none. */
  driverBuses: (driver: number) => listOrEmpty<DriverBus>('school_bus/driver_buses/', { driver_id: driver }),

  // ---- routes and stops
  routes: (school: number) => listOrEmpty<Route>('school_bus/route_retrieveAll/', { school_id: school }),
  getRoute: async (id: number) => (await api.post<Route>('school_bus/route_retrieve/', { id })).data,
  createRoute: (payload: Omit<Route, 'id' | 'is_active'>) => api.post<Route>('school_bus/route_create/', payload),
  updateRoute: (payload: Partial<Route> & { id: number }) => api.post<Route>('school_bus/route_update/', payload),
  deleteRoute: (id: number) => api.post('school_bus/route_delete/', { id }),
  stops: (school: number) => listOrEmpty<BusStop>('school_bus/busstop_retrieveAll/', { school_id: school }),
  createStop: (payload: Omit<BusStop, 'id' | 'is_active'>) => api.post<BusStop>('school_bus/busstop_create/', payload),
  updateStop: (payload: Partial<BusStop> & { id: number }) => api.post<BusStop>('school_bus/busstop_update/', payload),
  deleteStop: (id: number) => api.post('school_bus/busstop_delete/', { id }),

  // ---- students (StudentProfile.bus; student_update is a partial update)
  setStudentBus: (student: number, bus: number | null) => api.post('student_prof/student_update/', { id: student, bus }),

  // ---- location
  /** Latest location of a bus, or null when none was ever sent. */
  liveLocation: async (bus: number): Promise<BusLocation | null> => {
    const res = await api.post<BusLocation>('school_bus/buslocation_retrieve_busid/', { id: bus }, { allowError: true });
    return res.ok ? res.data : null;
  },
  /** Saves the bus's current position (one row per bus, updated in place). */
  sendLocation: (bus: number, latitude: number, longitude: number) => api.post<BusLocation>('school_bus/buslocation_create/', { bus, latitude, longitude }),

  // ---- driver attendance (selfie compared with the driver's profile photo, today only)
  attendanceFilter: async (filters: Filters) => (await api.post<DriverAttendance[]>('school_bus/driver_attendance_filter/', { filters })).data ?? [],
  attendanceDay: async (driver: number, date: string) =>
    (await api.post<DriverAttendance | null>('school_bus/driver_atte_retrive_by_date/', { user: driver, date })).data ?? null,
  attendanceMonth: (driver: number, month: string) => listOrEmpty<DriverAttendance>('school_bus/driver_atte_retrive_by_month/', { user: driver, month }),
  checkIn: (payload: { date: string; photo: File; user?: number; location?: string }) => api.upload<DriverAttendance>('school_bus/driver_atte_create/', payload),
  checkOut: (payload: { date: string; out_photo: File; out_time: string; user?: number }) => api.upload<DriverAttendance>('school_bus/driver_atte_update/', payload),
};

/** "HH:MM:SS" or "HH:MM" to "HH:MM" for time inputs. */
export const hhmmOf = (t: string | null | undefined) => (t ? t.slice(0, 5) : '');

/** True when two [start, end) time ranges overlap (same rule as route_create). */
export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return !(aEnd <= bStart || aStart >= bEnd);
}

/** OpenStreetMap link for a position (no map library is bundled). */
export function mapLink(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}
