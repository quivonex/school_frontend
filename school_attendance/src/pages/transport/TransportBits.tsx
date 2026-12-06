import { Bus, CalendarCheck, MapPin, Route, UserRound, Users } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

export function TransportTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [];
  if (can('school_bus/bus_retrieveAll_by_school/')) tabs.push({ to: '/transport', label: 'Vehicles', icon: <Bus className="h-4 w-4" />, end: true });
  if (can('school_bus/driver_retrieveAll_by_school/')) tabs.push({ to: '/transport/drivers', label: 'Drivers', icon: <UserRound className="h-4 w-4" /> });
  if (can('school_bus/route_retrieveAll/')) tabs.push({ to: '/transport/routes', label: 'Routes & stops', icon: <Route className="h-4 w-4" /> });
  if (can('student_prof/student_filter/')) tabs.push({ to: '/transport/students', label: 'Students', icon: <Users className="h-4 w-4" /> });
  if (can('school_bus/buslocation_retrieve_busid/') && can('school_bus/bus_retrieveAll_by_school/'))
    tabs.push({ to: '/transport/live', label: 'Bus location', icon: <MapPin className="h-4 w-4" /> });
  if (can('school_bus/driver_attendance_filter/')) tabs.push({ to: '/transport/attendance', label: 'Driver attendance', icon: <CalendarCheck className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}

