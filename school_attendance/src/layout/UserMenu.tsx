import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ChevronDown, KeyRound, LogOut, MonitorSmartphone, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { ROLE_LABELS } from '@/config/roles';
import { Avatar, ConfirmDialog, Dropdown, useToast } from '@/components/ui';
import { errorMessage } from '@/api/errors';

export function displayName(user: { full_name?: string; first_name?: string; last_name?: string; username: string } | null): string {
  if (!user) return '';
  return user.full_name?.trim() || [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.username;
}

export function UserMenu() {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, setConfirm] = useState<'logout' | 'all' | null>(null);
  if (!user) return null;
  const name = displayName(user);

  return (
    <>
      <Dropdown
        header={
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{name}</p>
            <p className="truncate text-xs text-slate-500">
              {ROLE_LABELS[user.role]} · @{user.username}
            </p>
          </div>
        }
        items={[
          { key: 'profile', label: 'My profile', icon: <UserRound className="h-4 w-4" />, onSelect: () => navigate('/profile') },
          { key: 'password', label: 'Change password', icon: <KeyRound className="h-4 w-4" />, onSelect: () => navigate('/change-password') },
          { key: 'privacy', label: 'Privacy', icon: <ShieldCheck className="h-4 w-4" />, onSelect: () => navigate('/privacy') },
          { key: 'all', label: 'Sign out everywhere', icon: <MonitorSmartphone className="h-4 w-4" />, onSelect: () => setConfirm('all') },
          { key: 'logout', label: 'Sign out', icon: <LogOut className="h-4 w-4" />, danger: true, onSelect: () => setConfirm('logout') },
        ]}
        trigger={({ toggle, ...aria }) => (
          <button
            type="button"
            onClick={toggle}
            {...aria}
            className="flex items-center gap-2 rounded-lg p-1 pr-2 text-left hover:bg-slate-100"
            aria-label="Account menu"
          >
            <Avatar name={name} size="sm" />
            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-[10rem] truncate text-sm font-medium text-slate-800">{name}</span>
              <span className="block text-xs text-slate-500">{ROLE_LABELS[user.role]}</span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>
        )}
      />

      <ConfirmDialog
        open={confirm === 'logout'}
        title="Sign out?"
        message="You will need to log in again to continue."
        confirmLabel="Sign out"
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          await logout();
          navigate('/login', { replace: true });
        }}
      />
      <ConfirmDialog
        open={confirm === 'all'}
        title="Sign out on every device?"
        message="All your sessions, on phones and computers, will end. You will be signed out here too."
        confirmLabel="Sign out everywhere"
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          try {
            await logoutAll();
            navigate('/login', { replace: true });
          } catch (error) {
            setConfirm(null);
            toast.error('Could not sign out everywhere', errorMessage(error));
          }
        }}
      />
    </>
  );
}
