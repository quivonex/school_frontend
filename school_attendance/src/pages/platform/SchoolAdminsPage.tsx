import { useState } from 'react';
import { KeyRound, Pencil, Plus } from 'lucide-react';
import { schoolsApi, type Filters, type SchoolAdmin } from '@/api/schools';
import { Alert, Button, Combobox, IconButton, PageHeader, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import type { FieldDef } from '@/components/form/EntityForm';
import { useAuth, usePermissions } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { email, strongPassword } from '@/utils/validators';
import { str } from '@/utils/format';

type Editing = SchoolAdmin | 'new' | null;

/**
 * School admins. Super admin: every school, create and edit any admin.
 * School admin: their school's admins; can edit only their own account (backend rule).
 */
export function SchoolAdminsPage() {
  useDocumentTitle('School admins');
  const { user } = useAuth();
  const { can } = usePermissions();
  const toast = useToast();
  const { schools, schoolId } = useSchool();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const [schoolFilter, setSchoolFilter] = useState(isSuperAdmin && schoolId ? String(schoolId) : '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editing, setEditing] = useState<Editing>(null);

  const filters: Filters = {};
  if (isSuperAdmin && schoolFilter) filters.school = Number(schoolFilter);
  if (!isSuperAdmin && user?.school) filters.school = user.school;
  if (search.trim()) filters.username__icontains = search.trim();

  const { data, loading, error, reload } = useAsync(
    () => schoolsApi.filterAdmins(filters, { page, page_size: pageSize }),
    [schoolFilter, search, page, pageSize],
  );

  const schoolOptions = schools.map((s) => ({ value: String(s.id), label: s.school_name, description: s.register_number }));
  const schoolName = (id: number) => schools.find((s) => s.id === id)?.school_name ?? (id === user?.school ? user?.school_name : null) ?? `School #${id}`;
  const canEditRow = (row: SchoolAdmin) => isSuperAdmin || row.id === user?.id;

  const isNew = editing === 'new';
  const current = editing && editing !== 'new' ? editing : null;
  const fields: FieldDef[] = [
    {
      name: 'school',
      label: 'School',
      type: 'combobox',
      required: true,
      options: schoolOptions,
      disabled: !isSuperAdmin,
      wide: true,
    },
    { name: 'first_name', label: 'First name', required: true, maxLength: 150 },
    { name: 'last_name', label: 'Last name', required: true, maxLength: 150 },
    { name: 'username', label: 'Username', required: true, maxLength: 150 },
    { name: 'email', label: 'E-mail', type: 'email', required: true, validators: [email] },
    {
      name: 'password',
      label: isNew ? 'Password' : 'New password',
      type: 'password',
      required: isNew,
      hint: isNew ? 'At least 8 characters with letters and numbers.' : 'Leave empty to keep the current password.',
      validators: [(v) => (v ? strongPassword('ADMIN')(v) : null)],
    },
    {
      name: 'confirm',
      label: 'Confirm password',
      type: 'password',
      required: isNew,
      sameAs: 'password',
    },
  ];

  const save = async (values: Record<string, string>) => {
    const payload = {
      school: Number(values.school),
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
    };
    if (isNew) {
      await schoolsApi.createAdmin({ ...payload, password: values.password });
      toast.success('Admin created', `${payload.username} can now sign in.`);
    } else if (current) {
      await schoolsApi.updateAdmin({ ...payload, id: current.id, ...(values.password ? { password: values.password } : {}) });
      toast.success('Admin updated', payload.username);
    }
    setEditing(null);
    reload();
  };

  const columns: Column<SchoolAdmin>[] = [
    {
      key: 'name',
      header: 'Admin',
      sortValue: (a) => `${a.first_name} ${a.last_name}`,
      render: (a) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{`${a.first_name} ${a.last_name}`.trim() || a.username}</p>
          <p className="truncate text-xs text-slate-500">@{a.username}</p>
        </div>
      ),
    },
    { key: 'email', header: 'E-mail' },
    { key: 'school', header: 'School', render: (a) => schoolName(a.school), hideOnMobile: !isSuperAdmin },
  ];

  return (
    <>
      <PageHeader
        title="School admins"
        description={isSuperAdmin ? 'Admin accounts of every school.' : 'Admin accounts of your school.'}
        actions={
          can('school/adm_profile/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New admin
            </Button>
          )
        }
      />
      {!isSuperAdmin && (
        <Alert tone="info" className="mb-4">
          You can edit your own admin account here. Only the super admin can add admins or edit other admins.
        </Alert>
      )}
      <TableCard
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search by username"
              className="w-full sm:w-64"
            />
            {isSuperAdmin && (
              <Combobox
                className="w-full sm:w-64"
                value={schoolFilter}
                onChange={(v) => {
                  setSchoolFilter(v);
                  setPage(1);
                }}
                options={schoolOptions}
                placeholder="All schools"
              />
            )}
          </>
        }
        footer={
          <Pagination
            meta={data?.pagination ?? null}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            disabled={loading}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={data?.data ?? []}
          rowKey={(a) => a.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No admins found"
          actions={(a) =>
            canEditRow(a) ? (
              <IconButton
                label={a.id === user?.id ? 'Edit my account' : 'Edit'}
                tone="primary"
                icon={a.id === user?.id ? <KeyRound className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                onClick={() => setEditing(a)}
              />
            ) : null
          }
        />
      </TableCard>

      <EntityFormModal
        open={editing !== null}
        title={isNew ? 'New school admin' : `Edit ${current?.username ?? ''}`}
        fields={fields}
        initialValues={
          current
            ? { school: str(current.school), first_name: current.first_name, last_name: current.last_name, username: current.username, email: current.email ?? '', password: '', confirm: '' }
            : { school: schoolFilter || (schoolId ? String(schoolId) : ''), password: '', confirm: '' }
        }
        submitLabel={isNew ? 'Create admin' : 'Save'}
        onSubmit={save}
        onClose={() => setEditing(null)}
      />
    </>
  );
}
