import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, Save } from 'lucide-react';
import { setupApi } from '@/api/setup';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardFooter, CardHeader, Checkbox, ErrorState, Input, PageHeader, Skeleton, useToast } from '@/components/ui';
import { ALWAYS_VISIBLE, NAV_GROUPS, TAB_ALIASES, canSeeItem } from '@/config/navigation';
import { ROLE_LABELS, type Role } from '@/config/roles';
import { usePermissions } from '@/auth/useAuth';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';

const LIMITABLE_ROLES: Role[] = ['TEACHER', 'STAFF', 'STUDENT', 'DRIVER'];

/**
 * Role tab access (school/role/save/, school/role/retrieve/). Lets an admin hide modules a role
 * may use. It can only hide: the backend role table still decides what a role is allowed to do.
 */
export function TabAccessPage() {
  useDocumentTitle('Role & tab access');
  const { can } = usePermissions();
  const toast = useToast();
  const [role, setRole] = useState<Role>('TEACHER');
  const record = useAsync(() => setupApi.roleTabs(role), [role]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [others, setOthers] = useState('');
  const [saving, setSaving] = useState(false);

  // Modules the backend allows for this role (the only ones that can be ticked).
  const groups = useMemo(
    () =>
      NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => !ALWAYS_VISIBLE.has(item.key) && canSeeItem(role, item)) })).filter(
        (g) => g.items.length > 0,
      ),
    [role],
  );
  const webKeys = useMemo(() => new Set(groups.flatMap((g) => g.items.map((i) => i.key))), [groups]);

  useEffect(() => {
    const tabs = record.data?.allowed_tabs ?? [];
    // Modules split from an allowed older item count as allowed (see TAB_ALIASES).
    const aliased = Object.entries(TAB_ALIASES).filter(([, parent]) => tabs.includes(parent)).map(([key]) => key);
    setSelected(new Set([...tabs, ...aliased].filter((t) => webKeys.has(t))));
    setOthers(tabs.filter((t) => !webKeys.has(t)).join(', '));
  }, [record.data, webKeys]);

  const toggle = (key: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const save = async () => {
    const extra = others
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    setSaving(true);
    try {
      await setupApi.saveRoleTabs(role, [...selected, ...extra]);
      toast.success('Tab access saved', `${ROLE_LABELS[role]}: ${selected.size ? `${selected.size} web modules` : 'no web limit'}`);
      record.reload();
    } catch (err) {
      toast.error('Could not save tab access', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const limited = selected.size > 0;

  return (
    <>
      <PageHeader title="Role & tab access" description="Hide modules from a role's menu." />
      <Alert tone="warning" className="mb-4" title="Applies to every school">
        The backend keeps one tab list per role (not per school), so a change here affects this role in all schools.
      </Alert>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Role">
        {LIMITABLE_ROLES.map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={r === role}
            onClick={() => setRole(r)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset',
              r === role ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
            )}
          >
            {ROLE_LABELS[r]}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          icon={<LayoutGrid className="h-5 w-5" />}
          title={`${ROLE_LABELS[role]} modules`}
          description={
            limited
              ? 'Only the ticked modules appear in this role’s menu (plus dashboard, profile and privacy).'
              : 'Nothing ticked: the menu is not limited; the role sees every module the backend allows.'
          }
          actions={<Badge tone={limited ? 'warning' : 'success'}>{limited ? `${selected.size} selected` : 'No limit'}</Badge>}
        />
        <CardBody className="space-y-5">
          {record.error ? (
            <ErrorState message={record.error} onRetry={record.reload} />
          ) : record.loading ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-6" />
              ))}
            </div>
          ) : (
            <>
              {groups.map((group) => (
                <fieldset key={group.key}>
                  <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{group.label}</legend>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((item) => (
                      <Checkbox
                        key={item.key}
                        name={`tab-${item.key}`}
                        label={item.label}
                        description={item.description}
                        checked={selected.has(item.key)}
                        disabled={!can('school/role/save/')}
                        onChange={() => toggle(item.key)}
                      />
                    ))}
                  </div>
                </fieldset>
              ))}
              <div className="max-w-xl">
                <label htmlFor="other-tabs" className="text-sm font-medium text-slate-700">
                  Other tab names
                </label>
                <Input
                  id="other-tabs"
                  value={others}
                  onChange={(e) => setOthers(e.target.value)}
                  placeholder="Comma separated"
                  disabled={!can('school/role/save/')}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Tab names stored by other apps (for example the mobile apps). They are kept as they are when you save.
                </p>
              </div>
            </>
          )}
        </CardBody>
        {can('school/role/save/') && (
          <CardFooter>
            <Button variant="outline" onClick={() => setSelected(new Set())} disabled={saving || !limited}>
              Remove limit
            </Button>
            <Button onClick={save} loading={saving} leftIcon={<Save className="h-4 w-4" />} disabled={record.loading}>
              Save
            </Button>
          </CardFooter>
        )}
      </Card>
    </>
  );
}
