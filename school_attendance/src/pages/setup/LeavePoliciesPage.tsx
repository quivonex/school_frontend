import { LEAVE_POLICY_ROLES, setupApi, type LeavePolicy } from '@/api/setup';
import { Alert, Badge } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { wholeNumber } from '@/utils/validators';
import { bool, str } from '@/utils/format';

/**
 * Leave days per year for each staff role. The yearly rollover resets teacher leave balances from
 * the policy whose role matches the teacher's role (Teacher, Principal, Clerk...).
 */
export function LeavePoliciesPage() {
  const { can } = usePermissions();
  return (
    <RequireSchool>
      {(schoolId) => (
        <CrudPage<LeavePolicy>
          title="Leave policies"
          description="Yearly leave days per role."
          noun="leave policy"
          deps={[schoolId]}
          load={() => setupApi.leavePolicies(schoolId)}
          rowKey={(p) => p.id}
          sort={(a, b) => a.role.localeCompare(b.role)}
          searchText={(p) => p.role}
          intro={
            <Alert tone="info" className="mb-4">
              Keep one policy per role. The academic year rollover uses the policy whose role matches the teacher's role.
            </Alert>
          }
          columns={[
            { key: 'role', header: 'Role', sortValue: (p) => p.role, render: (p) => <span className="font-medium text-slate-900">{p.role}</span> },
            { key: 'sick_leave', header: 'Sick', align: 'center' },
            { key: 'casual_leave', header: 'Casual', align: 'center' },
            { key: 'personal_leave', header: 'Paid', align: 'center' },
            {
              key: 'carry',
              header: 'Carry forward',
              render: (p) =>
                p.carry_forward_paid_leave ? <Badge tone="success">{p.max_carry_forward ? `Up to ${p.max_carry_forward}` : 'No limit'}</Badge> : <Badge>No</Badge>,
            },
          ]}
          fields={() => [
            {
              name: 'role',
              label: 'Role',
              type: 'combobox',
              required: true,
              options: LEAVE_POLICY_ROLES.map((r) => ({ value: r, label: r })),
              wide: true,
            },
            { name: 'sick_leave', label: 'Sick leave (days)', inputMode: 'numeric', required: true, validators: [wholeNumber] },
            { name: 'casual_leave', label: 'Casual leave (days)', inputMode: 'numeric', required: true, validators: [wholeNumber] },
            { name: 'personal_leave', label: 'Paid leave (days)', inputMode: 'numeric', required: true, validators: [wholeNumber] },
            { name: 'max_carry_forward', label: 'Max days carried forward', inputMode: 'numeric', validators: [wholeNumber], hint: '0 = no limit' },
            { name: 'carry_forward_paid_leave', label: 'Carry unused paid leave to next year', type: 'checkbox', wide: true },
          ]}
          toValues={(p) => ({
            role: p?.role ?? '',
            sick_leave: str(p?.sick_leave ?? 0),
            casual_leave: str(p?.casual_leave ?? 0),
            personal_leave: str(p?.personal_leave ?? 0),
            max_carry_forward: str(p?.max_carry_forward ?? 0),
            carry_forward_paid_leave: str(p?.carry_forward_paid_leave ?? false),
          })}
          create={
            can('school/leave_policy_create/')
              ? (v) => setupApi.createLeavePolicy({ school: schoolId, ...toPayload(v) })
              : undefined
          }
          update={can('school/leave_policy_update/') ? (row, v) => setupApi.updateLeavePolicy({ id: row.id, school: schoolId, ...toPayload(v) }) : undefined}
        />
      )}
    </RequireSchool>
  );
}

function toPayload(v: Record<string, string>) {
  return {
    role: v.role,
    sick_leave: Number(v.sick_leave || 0),
    casual_leave: Number(v.casual_leave || 0),
    personal_leave: Number(v.personal_leave || 0),
    max_carry_forward: Number(v.max_carry_forward || 0),
    carry_forward_paid_leave: bool(v.carry_forward_paid_leave),
  };
}
