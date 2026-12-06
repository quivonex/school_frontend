import { Link } from 'react-router';
import { ArrowRight, KeyRound } from 'lucide-react';
import { Alert, Badge, Card, CardHeader } from '@/components/ui';
import { useAuth } from '@/auth/useAuth';
import { CURRENT_BATCH, navigationFor } from '@/config/navigation';
import { useTabAccess } from '@/auth/TabAccess';
import { ROLE_LABELS } from '@/config/roles';
import { privacyApi } from '@/api/privacy';
import { useAsync } from '@/hooks/useAsync';
import { formatDate, formatDateTime } from '@/utils/format';
import { RequireSchool } from '@/school/RequireSchool';
import { SchoolAdminDashboard, SuperAdminDashboard } from './dashboard/AdminDashboards';
import { DriverDashboard, StaffDashboard, StudentDashboard, TeacherDashboard } from './dashboard/PersonalDashboards';
import { displayName } from '@/layout/UserMenu';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Role dashboard. Every number comes from an authorized backend list (see dashboard/dashboardData.ts);
 * nothing is hard-coded. Below it: privacy reminder, all modules of the role and account tips.
 */
export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const tabs = useTabAccess();
  const consent = useAsync(async () => (await privacyApi.consent()).data, []);
  if (!user) return null;

  const modules = navigationFor(user.role, tabs)
    .flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
    .filter((item) => !['dashboard', 'profile', 'change-password', 'privacy'].includes(item.key));
  const pendingConsents = consent.data
    ? Object.values(consent.data.purposes).filter((entry) => entry.granted === null).length
    : null;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-700 via-primary-600 to-violet-600 px-6 py-6 text-white shadow-card">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10" aria-hidden />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-indigo-100">{formatDate(new Date().toISOString())}</p>
            <h1 className="mt-1 text-2xl font-semibold">
              {greeting()}, {displayName(user).split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              {ROLE_LABELS[user.role]}
              {user.school_name ? ` · ${user.school_name}` : user.role === 'SUPERADMIN' ? ' · All schools' : ''}
            </p>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium ring-1 ring-white/25 hover:bg-white/25"
          >
            My profile <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {pendingConsents ? (
        <Alert tone="warning">
          {pendingConsents} privacy consent(s) are waiting for your answer.{' '}
          <Link to="/privacy" className="font-medium underline">
            Review them
          </Link>
        </Alert>
      ) : null}

      <RoleDashboard role={user.role} profileId={user.profile_id ?? null} />

      <Card>
        <CardHeader title="All your modules" description={`Everything your role can open. Last sign-in: ${user.last_login ? formatDateTime(user.last_login) : 'first sign-in'}.`} />
        {modules.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-500">Your account has no modules yet. Use the account menu for your profile and privacy.</p>
        ) : (
          <ul className="grid gap-px overflow-hidden rounded-b-xl bg-slate-100 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key} className="bg-white">
                  <Link to={item.path} className="group flex h-full items-start gap-3 p-4 hover:bg-primary-50/40">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 group-hover:bg-primary-100">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900">{item.label}</span>
                        {item.batch > CURRENT_BATCH && <Badge>soon</Badge>}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">{item.description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader icon={<KeyRound className="h-5 w-5" />} title="Keep your account safe" />
        <ul className="grid gap-3 px-5 py-4 text-sm text-slate-600 sm:grid-cols-3">
          <li>Use a password you don't use anywhere else. <Link className="font-medium text-primary-600" to="/change-password">Change it</Link></li>
          <li>Lost a phone? Sign out on every device from <Link className="font-medium text-primary-600" to="/profile">My profile</Link>.</li>
          <li>Never share the 6-digit reset code. School staff will never ask for it.</li>
        </ul>
      </Card>
    </div>
  );
}

function RoleDashboard({ role, profileId }: { role: string; profileId: number | null }) {
  if (role === 'SUPERADMIN') return <SuperAdminDashboard />;
  if (role === 'DRIVER') return <DriverDashboard driverId={profileId} />;
  return (
    <RequireSchool>
      {(schoolId) =>
        role === 'ADMIN' ? (
          <SchoolAdminDashboard schoolId={schoolId} />
        ) : role === 'TEACHER' ? (
          <TeacherDashboard schoolId={schoolId} />
        ) : role === 'STUDENT' ? (
          <StudentDashboard schoolId={schoolId} />
        ) : (
          <StaffDashboard schoolId={schoolId} />
        )
      }
    </RequireSchool>
  );
}
