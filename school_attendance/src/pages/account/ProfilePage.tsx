import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AtSign, Building2, CalendarClock, KeyRound, Mail, MapPin, MonitorSmartphone, Phone, ShieldCheck, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar, Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, PageHeader, useToast } from '@/components/ui';
import { useAuth } from '@/auth/useAuth';
import { ROLE_LABELS } from '@/config/roles';
import { formatDateTime } from '@/utils/format';
import { errorMessage } from '@/api/errors';
import { displayName } from '@/layout/UserMenu';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function Row({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm text-slate-800">{value || <span className="text-slate-400">Not set</span>}</dd>
      </div>
    </div>
  );
}

/** GET auth/me/ data. Details are edited in the school's modules (teacher, student, staff profiles). */
export function ProfilePage() {
  useDocumentTitle('My profile');
  const { user, logoutAll } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmAll, setConfirmAll] = useState(false);
  if (!user) return null;
  const name = displayName(user);

  return (
    <>
      <PageHeader title="My profile" description="Your account as stored by the school." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-col items-start gap-4 rounded-t-xl bg-gradient-to-r from-primary-50 via-white to-violet-50 px-5 py-5 sm:flex-row sm:items-center">
            <Avatar name={name} size="lg" />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-900">{name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge tone="primary">{ROLE_LABELS[user.role]}</Badge>
                <Badge tone={user.is_active ? 'success' : 'danger'}>{user.is_active ? 'Active' : 'Disabled'}</Badge>
              </div>
            </div>
          </div>
          <CardBody>
            <dl className="grid gap-x-6 sm:grid-cols-2">
              <Row icon={<AtSign className="h-4 w-4" />} label="Username" value={user.username} />
              <Row icon={<Building2 className="h-4 w-4" />} label="School" value={user.school_name ?? (user.role === 'SUPERADMIN' ? 'All schools' : null)} />
              <Row icon={<Mail className="h-4 w-4" />} label="E-mail" value={user.email} />
              <Row icon={<Phone className="h-4 w-4" />} label="Contact number" value={user.contact_number} />
              <Row icon={<MapPin className="h-4 w-4" />} label="Address" value={user.address} />
              <Row icon={<UserRound className="h-4 w-4" />} label="First / last name" value={[user.first_name, user.last_name].filter(Boolean).join(' ')} />
              <Row icon={<CalendarClock className="h-4 w-4" />} label="Last sign-in" value={formatDateTime(user.last_login)} />
              <Row icon={<CalendarClock className="h-4 w-4" />} label="Account created" value={formatDateTime(user.created_at)} />
            </dl>
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              To correct your name, e-mail or contact details, ask your school admin: they are kept in your school profile.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={<ShieldCheck className="h-5 w-5" />} title="Security" description="Password and sessions" />
          <CardBody className="space-y-3">
            <Link to="/change-password" className="block">
              <Button variant="outline" fullWidth leftIcon={<KeyRound className="h-4 w-4" />}>
                Change password
              </Button>
            </Link>
            <Button variant="outline" fullWidth leftIcon={<MonitorSmartphone className="h-4 w-4" />} onClick={() => setConfirmAll(true)}>
              Sign out on every device
            </Button>
            <Link to="/privacy" className="block">
              <Button variant="ghost" fullWidth leftIcon={<ShieldCheck className="h-4 w-4" />}>
                Privacy and my data
              </Button>
            </Link>
          </CardBody>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmAll}
        title="Sign out on every device?"
        message="All your sessions, on phones and computers, will end. You will be signed out here too."
        confirmLabel="Sign out everywhere"
        onCancel={() => setConfirmAll(false)}
        onConfirm={async () => {
          try {
            await logoutAll();
            navigate('/login', { replace: true });
          } catch (error) {
            setConfirmAll(false);
            toast.error('Could not sign out everywhere', errorMessage(error));
          }
        }}
      />
    </>
  );
}
