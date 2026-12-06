import { ArrowUpCircle, FileText, GraduationCap, Soup } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

/** Sub-navigation of the Students module (only tabs the role may use). */
export function StudentTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [{ to: '/students', label: 'Students', icon: <GraduationCap className="h-4 w-4" />, end: true }];
  if (can('student_prof/promote/')) tabs.push({ to: '/students/promotion', label: 'Promotion', icon: <ArrowUpCircle className="h-4 w-4" /> });
  if (can('student_prof/foodlog/login/')) tabs.push({ to: '/students/food-log', label: 'Food log', icon: <Soup className="h-4 w-4" /> });
  if (can('student_prof/bonafide_filter/')) tabs.push({ to: '/students/certificates', label: 'Certificates', icon: <FileText className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}

/** Small round photo with initials fallback. */
export function Photo({ src, name, size = 'h-8 w-8' }: { src?: string | null; name: string; size?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return src ? (
    <img src={src} alt="" className={`${size} shrink-0 rounded-full border border-slate-200 object-cover`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700`}>
      {initials || '?'}
    </span>
  );
}
