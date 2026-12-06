import { useEffect, useMemo, useState } from 'react';
import { CircleCheck, UserPlus } from 'lucide-react';
import { profileName, profilesFor, PROFILE_ROLES, usersApi, type ProfileSummary } from '@/api/users';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardFooter, CardHeader, PageHeader, useToast } from '@/components/ui';
import { EntityFields, rulesFrom, type FieldDef } from '@/components/form/EntityForm';
import { useForm } from '@/components/form/useForm';
import { useAuth } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { ROLE_LABELS, ROLES, isRole, type Role } from '@/config/roles';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { email as emailRule, strongPassword } from '@/utils/validators';
import { PasswordChecklist } from '@/pages/account/PasswordChecklist';

const EMPTY: Record<string, string> = {
  role: '',
  school: '',
  profile_id: '',
  username: '',
  password: '',
  confirm: '',
  first_name: '',
  last_name: '',
  email: '',
  contact_number: '',
};

/**
 * POST auth/register/. Backend rules:
 *  - SUPERADMIN may create any role; ADMIN may create TEACHER / STUDENT / STAFF / DRIVER of their school.
 *  - TEACHER / STUDENT / STAFF / DRIVER logins are attached to an existing profile without a login.
 *  - ADMIN accounts need a school; admin and super admin passwords need letters and numbers.
 */
export function CreateLoginPage() {
  useDocumentTitle('Create login');
  const { user } = useAuth();
  const toast = useToast();
  const { schools, schoolId } = useSchool();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const roleChoices: readonly Role[] = isSuperAdmin ? ROLES : PROFILE_ROLES;
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ username: string; role: Role } | null>(null);
  const [busy, setBusy] = useState(false);

  const form = useForm<Record<string, string>>({
    initialValues: { ...EMPTY, school: isSuperAdmin ? (schoolId ? String(schoolId) : '') : String(user?.school ?? '') },
    rules: {},
    onSubmit: async () => undefined,
  });
  const { values, setValue } = form;
  const role = isRole(values.role) ? values.role : null;
  const needsProfile = role !== null && PROFILE_ROLES.includes(role);
  const needsSchool = role === 'ADMIN' || needsProfile;

  // Profiles of the chosen role and school that have no login yet.
  useEffect(() => {
    setProfiles([]);
    setProfilesError(null);
    if (!needsProfile || !role || !values.school) return;
    let cancelled = false;
    setProfilesLoading(true);
    profilesFor(role, Number(values.school))
      .then((rows) => !cancelled && setProfiles(rows.filter((p) => !p.user)))
      .catch((err) => !cancelled && setProfilesError(errorMessage(err)))
      .finally(() => !cancelled && setProfilesLoading(false));
    return () => {
      cancelled = true;
    };
  }, [needsProfile, role, values.school]);

  const fields = useMemo<FieldDef[]>(() => {
    const list: FieldDef[] = [
      {
        name: 'role',
        label: 'Role',
        type: 'select',
        required: true,
        options: roleChoices.map((r) => ({ value: r, label: ROLE_LABELS[r] })),
        onValueChange: () => setValue('profile_id', ''),
      },
    ];
    if (needsSchool) {
      list.push({
        name: 'school',
        label: 'School',
        type: 'combobox',
        required: true,
        disabled: !isSuperAdmin,
        options: isSuperAdmin
          ? schools.map((s) => ({ value: String(s.id), label: s.school_name, description: s.register_number }))
          : [{ value: String(user?.school ?? ''), label: user?.school_name ?? 'My school' }],
        onValueChange: () => setValue('profile_id', ''),
      });
    }
    if (needsProfile && role) {
      list.push({
        name: 'profile_id',
        label: `${ROLE_LABELS[role]} profile`,
        type: 'combobox',
        required: true,
        wide: true,
        loading: profilesLoading,
        disabled: !values.school,
        placeholder: values.school ? `Select a ${ROLE_LABELS[role].toLowerCase()} without a login` : 'Select the school first',
        hint: profilesError ?? `Only ${ROLE_LABELS[role].toLowerCase()} profiles that don't have a login yet are listed.`,
        options: profiles.map((p) => ({
          value: String(p.id),
          label: profileName(p),
          description: [p.role, p.standard && `Std ${p.standard}${p.division ? `-${p.division}` : ''}`, `ID ${p.id}`].filter(Boolean).join(' · '),
        })),
      });
    }
    list.push(
      { name: 'username', label: 'Username', required: true, maxLength: 150 },
      { name: 'email', label: 'E-mail', type: 'email', validators: [emailRule], required: role === 'ADMIN', hint: role === 'ADMIN' ? undefined : 'Optional. Needed for password reset by e-mail.' },
      { name: 'password', label: 'Password', type: 'password', required: true, validators: [strongPassword(role)] },
      { name: 'confirm', label: 'Confirm password', type: 'password', required: true, sameAs: 'password' },
    );
    if (role === 'ADMIN' || role === 'SUPERADMIN') {
      list.push(
        { name: 'first_name', label: 'First name', maxLength: 150, required: role === 'ADMIN' },
        { name: 'last_name', label: 'Last name', maxLength: 150, required: role === 'ADMIN' },
        { name: 'contact_number', label: 'Contact number', inputMode: 'tel', maxLength: 20 },
      );
    }
    return list;
  }, [roleChoices, needsSchool, needsProfile, role, isSuperAdmin, schools, user, profilesLoading, profilesError, profiles, values.school, setValue]);

  const submit = async () => {
    // Validate with the rules of the fields currently shown.
    const rules = rulesFrom(fields);
    const errors: Record<string, string> = {};
    for (const [name, rule] of Object.entries(rules)) {
      const list = typeof rule === 'function' ? rule(values) : rule ?? [];
      for (const validate of list) {
        const message = validate(values[name] ?? '');
        if (message) {
          errors[name] = message;
          break;
        }
      }
    }
    form.setErrors(errors);
    if (Object.keys(errors).length || !role) return;

    try {
      const result = await usersApi.register({
        role,
        username: values.username.trim(),
        password: values.password,
        ...(values.email.trim() ? { email: values.email.trim() } : {}),
        ...(needsSchool && values.school ? { school: Number(values.school) } : {}),
        ...(needsProfile ? { profile_id: Number(values.profile_id) } : {}),
        ...(values.first_name.trim() ? { first_name: values.first_name.trim() } : {}),
        ...(values.last_name.trim() ? { last_name: values.last_name.trim() } : {}),
        ...(values.contact_number.trim() ? { contact_number: values.contact_number.trim() } : {}),
      });
      setCreated({ username: result.data.user.username, role });
      toast.success('Login created', `${result.data.user.username} can now sign in.`);
      form.setValues({ ...EMPTY, role: values.role, school: values.school });
    } catch (err) {
      const fieldErrors = (err as { fieldErrors?: Record<string, string> }).fieldErrors ?? {};
      if (Object.keys(fieldErrors).length) form.setErrors(fieldErrors);
      else form.setErrors({ _form: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title="Create login" description="Give a person a username and password to sign in." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader icon={<UserPlus className="h-5 w-5" />} title="New login" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSubmit();
            }}
            noValidate
          >
            <CardBody className="space-y-4">
              {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
              <EntityFields fields={fields} values={values} errors={form.errors} setValue={setValue} />
              {values.password && <PasswordChecklist password={values.password} role={role} />}
            </CardBody>
            <CardFooter>
              <Button type="submit" loading={busy} leftIcon={<UserPlus className="h-4 w-4" />}>
                Create login
              </Button>
            </CardFooter>
          </form>
        </Card>
        <div className="space-y-4">
          {created && (
            <Alert tone="success" title="Login created">
              <span className="flex items-center gap-1.5">
                <CircleCheck className="h-4 w-4" /> {created.username} ({ROLE_LABELS[created.role]}) can sign in now.
              </span>
            </Alert>
          )}
          <Card>
            <CardHeader title="Who can create what" />
            <CardBody className="space-y-2 text-sm text-slate-600">
              <p>
                <strong className="text-slate-800">Super admin:</strong> any role.
              </p>
              <p>
                <strong className="text-slate-800">School admin:</strong> teachers, students, staff and drivers of their own school.
              </p>
              <p>Teacher, student, staff and driver logins are linked to an existing profile. Create the profile first in its module.</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );

  // Local submit state (the form helper's own submit is not used: fields change with the role).
  function runSubmit() {
    setBusy(true);
    return submit().finally(() => setBusy(false));
  }
}
