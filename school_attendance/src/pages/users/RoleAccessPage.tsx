import { Check, Minus, ShieldCheck } from 'lucide-react';
import { Alert, Card, CardHeader, PageHeader } from '@/components/ui';
import { ALWAYS_VISIBLE, NAV_GROUPS, canSeeItem } from '@/config/navigation';
import { allowedEndpoints } from '@/auth/permissions';
import { ROLE_LABELS, ROLES } from '@/config/roles';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Read-only matrix of the backend role table (accounts/access_policy.py, copied by
 * `npm run sync-policy`): which modules each role can open and how many actions it may call.
 * Permissions are code on the backend, so they are changed there, not here.
 */
export function RoleAccessPage() {
  useDocumentTitle('Role access');
  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !ALWAYS_VISIBLE.has(i.key)) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Role access" description="What each role is allowed to do, from the backend role table." />
      <Alert tone="info" className="mb-4">
        These permissions are enforced by the server. To change them, edit <code>accounts/access_policy.py</code> in the
        backend and run <code>npm run sync-policy</code> here. To hide modules from a role's menu, use Role &amp; tab access.
      </Alert>
      <Card className="overflow-hidden">
        <CardHeader icon={<ShieldCheck className="h-5 w-5" />} title="Modules by role" description="✓ = the role can open the module; the number is how many of its actions the role may use." />
        <div className="overflow-x-auto scrollbar-thin">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th scope="col" className="sticky left-0 bg-slate-50 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Module
                </th>
                {ROLES.map((role) => (
                  <th key={role} scope="col" className="whitespace-nowrap px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <GroupRows key={group.key} label={group.label} items={group.items} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function GroupRows({ label, items }: { label: string; items: (typeof NAV_GROUPS)[number]['items'] }) {
  return (
    <>
      <tr className="bg-slate-50/50">
        <th colSpan={ROLES.length + 1} scope="colgroup" className="px-4 py-1.5 text-left text-[0.7rem] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </th>
      </tr>
      {items.map((item) => (
        <tr key={item.key} className="border-t border-slate-100">
          <th scope="row" className="sticky left-0 bg-white px-4 py-2 text-left font-medium text-slate-800">
            {item.label}
          </th>
          {ROLES.map((role) => {
            const visible = canSeeItem(role, item);
            const count = (item.anyOf ?? []).reduce((n, prefix) => n + allowedEndpoints(role, prefix).length, 0);
            return (
              <td key={role} className="px-3 py-2 text-center">
                {visible ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Check className="h-4 w-4" aria-label="Allowed" />
                    {role !== 'SUPERADMIN' && count > 0 && <span className="text-xs text-slate-500">{count}</span>}
                  </span>
                ) : (
                  <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="Not allowed" />
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
