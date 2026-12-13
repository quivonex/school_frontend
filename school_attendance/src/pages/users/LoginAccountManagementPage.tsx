import { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { usersApi, PROFILE_ROLES, type AccountSummary } from '@/api/users';
import type { User } from '@/api/types';
import { errorMessage, isApiError } from '@/api/errors';
import { Alert, Button, Card, CardBody, Input, Modal, PageHeader, PasswordInput, useToast } from '@/components/ui';
import { ROLE_LABELS } from '@/config/roles';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { email as emailRule, passwordProblems } from '@/utils/validators';
import { CreateLoginPage } from './CreateLoginPage';

type Action = 'view' | 'edit' | 'reset' | 'status';
export function LoginAccountManagementPage() {
  useDocumentTitle('Login account management');
  const toast = useToast();
  const [rows, setRows] = useState<User[]>([]);
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [pages, setPages] = useState(0);
  const [revision, refresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<User | null>(null);
  const [action, setAction] = useState<Action>('view');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailure('');
    const timer = window.setTimeout(() => {
      usersApi.accounts({ search, role, status: state, page, page_size: 20 }, controller.signal)
        .then(({ data }) => {
          if (controller.signal.aborted) return;
          setRows(data.accounts); setCount(data.count); setPages(data.total_pages);
          if (page > Math.max(1, data.total_pages)) setPage(Math.max(1, data.total_pages));
        })
        .catch((err) => { if (!controller.signal.aborted) { setRows([]); setFailure(errorMessage(err)); } })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, role, state, page, revision]);

  useEffect(() => {
    const controller = new AbortController();
    usersApi.summary(controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setSummary(data);
    }).catch(() => { if (!controller.signal.aborted) setSummary(null); });
    return () => controller.abort();
  }, [revision]);

  const close = useCallback(() => { setSelected(null); setPassword(''); setConfirmation(''); setDialogError(''); }, []);
  const closeCreate = useCallback(() => { setCreating(false); refresh((n) => n + 1); }, []);
  function open(row: User, next: Action) {
    setSelected(row); setAction(next); setUsername(row.username); setEmail(row.email ?? '');
    setPassword(''); setConfirmation(''); setDialogError('');
  }
  async function save() {
    if (!selected || busy) return;
    setDialogError('');
    if (action === 'edit' && (!username.trim() || emailRule(email))) {
      setDialogError(!username.trim() ? 'Username is required.' : 'Enter a valid e-mail address.'); return;
    }
    if (action === 'reset') {
      const problem = passwordProblems(password, selected.role)[0];
      if (problem || password !== confirmation) { setDialogError(problem || 'Passwords do not match.'); return; }
    }
    setBusy(true);
    try {
      if (action === 'edit') await usersApi.updateAccount(selected.id, { username: username.trim(), email: email.trim() || null });
      else if (action === 'reset') await usersApi.adminResetPassword({ user_id: selected.id, new_password: password });
      else if (action === 'status') await usersApi.setAccountStatus(selected.id, !selected.is_active);
      else return;
      toast.success('Account updated', 'Changes saved successfully.');
      close(); refresh((n) => n + 1);
    } catch (err) {
      setDialogError(isApiError(err) ? Object.values(err.fieldErrors).join(' ') || errorMessage(err) : errorMessage(err));
    } finally { setBusy(false); }
  }

  const cards = [
    ['Total accounts', summary?.total_accounts, 'text-primary-700'],
    ['Active accounts', summary?.active_accounts, 'text-emerald-700'],
    ['Inactive accounts', summary?.inactive_accounts, 'text-red-700'],
    ['Without login', summary?.without_login, 'text-amber-700'],
  ] as const;
  const selectClass = 'h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm';
  return <>
    <PageHeader title="Login account management" description="Manage credentials and sign-in access for school users."
      actions={<Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setCreating(true)}>Create login</Button>} />
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(([label, value, color]) => <Card key={label}><CardBody>
        <p className="text-sm text-slate-500">{label}</p><p className={'mt-2 text-2xl font-semibold ' + color}>{value ?? '—'}</p>
      </CardBody></Card>)}
    </div>
    <Card><CardBody className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input className="min-w-[180px] flex-1" aria-label="Search accounts" placeholder="Search name, username or email" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Role filter" className={selectClass} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All roles</option>{PROFILE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
        <select aria-label="Status filter" className={selectClass} value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
        <Button variant="outline" onClick={() => refresh((n) => n + 1)}>Refresh</Button>
      </div>
      {failure && <Alert tone="danger">{failure}</Alert>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr>{['Name / Username', 'Email', 'Role', 'School', 'Status', 'Actions'].map((label) => <th key={label} className="px-3 py-3 font-medium">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {!loading && !failure && rows.map((row) => <tr key={row.id}>
              <td className="px-3 py-3"><div className="font-medium text-slate-900">{row.full_name || [row.first_name, row.last_name].filter(Boolean).join(' ') || row.username}</div><div className="text-xs text-slate-500">{row.username}</div></td>
              <td className="px-3 py-3">{row.email || '—'}</td><td className="px-3 py-3">{ROLE_LABELS[row.role]}</td>
              <td className="px-3 py-3">{row.school_name || '—'}</td>
              <td className="px-3 py-3"><span className={'rounded-full px-2 py-1 text-xs font-medium ' + (row.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700')}>{row.is_active ? 'Active' : 'Inactive'}</span></td>
              <td className="px-3 py-3"><div className="flex flex-wrap gap-1">
                <Button size="sm" variant="ghost" onClick={() => open(row, 'view')}>View</Button>
                <Button size="sm" variant="outline" onClick={() => open(row, 'edit')}>Edit</Button>
                <Button size="sm" variant="outline" onClick={() => open(row, 'reset')}>Reset password</Button>
                <Button size="sm" variant={row.is_active ? 'danger' : 'success'} onClick={() => open(row, 'status')}>{row.is_active ? 'Deactivate' : 'Activate'}</Button>
              </div></td>
            </tr>)}
            {(loading || (!failure && rows.length === 0)) && <tr><td colSpan={6} className="py-10 text-center text-slate-500">{loading ? 'Loading accounts…' : 'No matching accounts.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
        <span>{count} accounts · Page {page} of {Math.max(1, pages)}</span>
        <div className="flex gap-2"><Button variant="outline" size="sm" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={loading || page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button></div>
      </div>
    </CardBody></Card>
    {creating && <Modal open onClose={closeCreate} title="Create login" size="xl"><CreateLoginPage /></Modal>}
    <Modal open={!!selected} onClose={close} busy={busy} title={action === 'view' ? 'Account details' : action === 'edit' ? 'Edit credentials' : action === 'reset' ? 'Reset password' : selected?.is_active ? 'Deactivate account' : 'Activate account'}>
      {selected && <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {dialogError && <Alert tone="danger">{dialogError}</Alert>}
        <p className="text-sm text-slate-600">{selected.username} · {ROLE_LABELS[selected.role]}</p>
        {action === 'view' && <dl className="space-y-2 text-sm"><dt className="font-medium">Email</dt><dd>{selected.email || 'Not registered'}</dd><dt className="font-medium">School</dt><dd>{selected.school_name || '—'}</dd><dt className="font-medium">Last login</dt><dd>{selected.last_login ? new Date(selected.last_login).toLocaleString() : 'Never'}</dd><dt className="font-medium">Status</dt><dd>{selected.is_active ? 'Active' : 'Inactive'}</dd></dl>}
        {action === 'edit' && <><label className="block text-sm">Username<Input required maxLength={150} value={username} onChange={(e) => setUsername(e.target.value)} /></label><label className="block text-sm">Email<Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><p className="text-xs text-slate-500">Changing credentials signs the user out on all devices.</p></>}
        {action === 'reset' && <><label className="block text-sm">New password<PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label><label className="block text-sm">Confirm password<PasswordInput autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></label></>}
        {action === 'status' && <p className="text-sm">{selected.is_active ? 'This user will be signed out and unable to sign in. Academic records are not deleted.' : 'Allow this account to sign in again. Profile restrictions still apply.'}</p>}
        <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={close}>{action === 'view' ? 'Close' : 'Cancel'}</Button>{action !== 'view' && <Button type="submit" loading={busy} variant={action === 'status' && selected.is_active ? 'danger' : 'primary'}>Confirm</Button>}</div>
      </form>}
    </Modal>
  </>;
}
