/** Staff form (staff.SchoolStaffProfile); rules copied from the model. */
import type { FieldDef } from '@/components/form/EntityForm';
import type { FormSection } from '@/components/form/SteppedForm';
import type { ComboOption } from '@/components/ui';
import { STAFF_ROLES, type StaffMember } from '@/api/staff';
import { BLOOD_GROUPS, GENDERS } from '@/hooks/useSchoolData';
import { pattern, wholeNumber } from '@/utils/validators';
import { str } from '@/utils/format';
import { EMPLOYMENT_TYPES, MARITAL_STATUSES } from '@/pages/teachers/teacherFields';

const digits = (n: number, label: string) => pattern(new RegExp(`^\\d{${n}}$`), `${label} must be exactly ${n} digits.`);
const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export const STAFF_FILES = ['staff_photo', 'pan_card', 'aadhar_card', 'degree_certificate', 'character_certificate'] as const;

export interface StaffFormContext {
  isNew: boolean;
  hasLogin: boolean;
  religion: (current?: string) => ComboOption[];
  caste: (current?: string) => ComboOption[];
  category: (current?: string) => ComboOption[];
}

export function staffSections(values: Record<string, string>, ctx: StaffFormContext): FormSection[] {
  const showLogin = ctx.isNew || !ctx.hasLogin;
  return [
    {
      key: 'personal',
      title: 'Personal',
      fields: [
        { name: 'first_name', label: 'First name', required: true, maxLength: 50 },
        { name: 'middle_name', label: 'Middle name', required: true, maxLength: 50 },
        { name: 'last_name', label: 'Last name', required: true, maxLength: 50 },
        { name: 'gender', label: 'Gender', type: 'select', required: true, options: GENDERS },
        { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true },
        { name: 'marital_status', label: 'Marital status', type: 'select', options: opts(MARITAL_STATUSES) },
        { name: 'blood_group', label: 'Blood group', type: 'combobox', required: true, options: BLOOD_GROUPS },
        { name: 'nationality', label: 'Nationality', required: true, maxLength: 100 },
        { name: 'religion', label: 'Religion', type: 'combobox', required: true, options: ctx.religion(values.religion) },
        { name: 'caste', label: 'Caste', type: 'combobox', options: ctx.caste(values.caste) },
        { name: 'sub_caste', label: 'Sub-caste', maxLength: 100 },
        { name: 'category', label: 'Category', type: 'combobox', options: ctx.category(values.category) },
        { name: 'aadhar_no', label: 'Aadhaar number', inputMode: 'numeric', maxLength: 12, validators: [digits(12, 'Aadhar Card number')] },
        { name: 'medical_conditions', label: 'Medical conditions', type: 'textarea', wide: true },
      ],
    },
    {
      key: 'contact',
      title: 'Contact',
      fields: [
        { name: 'mobile_number', label: 'Mobile number', required: true, inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Mobile number')] },
        { name: 'alternate_contact_number', label: 'Alternate number', inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Alternate contact number')] },
        { name: 'permanent_address', label: 'Permanent address', type: 'textarea', required: true, wide: true },
        { name: 'current_address', label: 'Current address', type: 'textarea', required: true, wide: true },
        { name: 'pincode', label: 'PIN code', inputMode: 'numeric', maxLength: 6, validators: [digits(6, 'Pincode')] },
      ],
    },
    {
      key: 'job',
      title: 'Job',
      fields: [
        { name: 'role', label: 'Role', type: 'select', required: true, options: opts(STAFF_ROLES) },
        { name: 'designation', label: 'Designation', required: true, maxLength: 100 },
        { name: 'employment_type', label: 'Employment type', type: 'select', options: opts(EMPLOYMENT_TYPES) },
        { name: 'joining_date', label: 'Joining date', type: 'date' },
        { name: 'highest_qualification', label: 'Highest qualification', required: true, maxLength: 255 },
        { name: 'specialization', label: 'Specialization', maxLength: 255 },
        { name: 'university_name', label: 'University', maxLength: 255 },
        { name: 'passing_year', label: 'Passing year', inputMode: 'numeric', maxLength: 4, validators: [digits(4, 'Passing year')] },
        { name: 'total_experience', label: 'Experience (years)', inputMode: 'numeric', validators: [wholeNumber] },
        { name: 'previous_organization', label: 'Previous organization', maxLength: 255 },
        { name: 'previous_designation', label: 'Previous designation', maxLength: 255 },
        { name: 'previous_release_date', label: 'Released on', type: 'date' },
        { name: 'is_active', label: 'Active (login enabled)', type: 'checkbox', hidden: ctx.isNew },
      ],
    },
    {
      key: 'documents',
      title: 'Documents & login',
      fields: [
        { name: 'staff_photo', label: 'Photo', type: 'file', accept: 'image/*' },
        { name: 'pan_card', label: 'PAN card', type: 'file', accept: 'image/*,.pdf' },
        { name: 'aadhar_card', label: 'Aadhaar card', type: 'file', accept: 'image/*' },
        { name: 'degree_certificate', label: 'Degree certificate', type: 'file', accept: 'image/*' },
        { name: 'character_certificate', label: 'Character certificate', type: 'file', accept: 'image/*' },
        ...(showLogin
          ? ([
              {
                name: 'username',
                label: 'Login username',
                required: ctx.isNew,
                maxLength: 150,
                hint: ctx.isNew ? undefined : 'No login yet. Fill both to create one.',
                check: (v: string, all: Record<string, string>) => (!ctx.isNew && !!v !== !!all.password ? 'Enter both username and password.' : null),
              },
              { name: 'password', label: 'Password', type: 'password', required: ctx.isNew },
            ] as FieldDef[])
          : []),
      ],
    },
  ];
}

export const STAFF_DEFAULTS: Record<string, string> = { gender: 'Male', marital_status: 'Single', role: 'Other', employment_type: 'Full-Time', nationality: 'Indian' };
export const STAFF_NULLABLE = ['joining_date', 'previous_release_date', 'passing_year', 'total_experience'];

export function staffToValues(s: StaffMember | null): Record<string, string> {
  if (!s) return { ...STAFF_DEFAULTS };
  const values: Record<string, string> = {};
  const all = staffSections({}, { isNew: false, hasLogin: true, religion: () => [], caste: () => [], category: () => [] });
  for (const f of all.flatMap((x) => x.fields)) if (f.type !== 'file') values[f.name] = f.type === 'checkbox' ? String(Boolean(s[f.name])) : str(s[f.name]);
  return values;
}

export const staffName = (s: { first_name?: unknown; middle_name?: unknown; last_name?: unknown }) => [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(' ');
