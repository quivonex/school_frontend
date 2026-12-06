/** Teacher form (school_class_teacher.teacherProfile); rules copied from the model and serializer. */
import type { FieldDef } from '@/components/form/EntityForm';
import type { FormSection } from '@/components/form/SteppedForm';
import type { ComboOption } from '@/components/ui';
import type { Teacher } from '@/api/teachers';
import { BLOOD_GROUPS, GENDERS } from '@/hooks/useSchoolData';
import { pattern, wholeNumber } from '@/utils/validators';
import { str } from '@/utils/format';

const digits = (n: number, label: string) => pattern(new RegExp(`^\\d{${n}}$`), `${label} must be exactly ${n} digits.`);
const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export const TEACHER_ROLES = ['Teacher', 'Principal', 'Clerk', 'Librarian', 'Lab Assistant', 'Admin Staff', 'Security', 'Peon', 'Other'] as const;
export const DESIGNATIONS = ['Teacher', 'Assistant Teacher', 'HOD', 'Principal', 'Clerk', 'Librarian', 'Lab Assistant', 'Admin Staff', 'Security', 'Peon', 'Other'] as const;
export const EMPLOYMENT_TYPES = ['Full-Time', 'Part-Time', 'Contract'] as const;
export const MARITAL_STATUSES = ['Single', 'Married', 'Divorced'] as const;

export interface TeacherFormContext {
  isNew: boolean;
  hasLogin: boolean;
  religion: (current?: string) => ComboOption[];
  caste: (current?: string) => ComboOption[];
  category: (current?: string) => ComboOption[];
}

export function teacherSections(values: Record<string, string>, ctx: TeacherFormContext): FormSection[] {
  const showLogin = ctx.isNew || !ctx.hasLogin;
  const personal: FieldDef[] = [
    { name: 'first_name', label: 'First name', required: true, maxLength: 50 },
    { name: 'middel_name', label: 'Middle name', required: true, maxLength: 50 },
    { name: 'last_name', label: 'Last name', required: true, maxLength: 50 },
    { name: 'gender', label: 'Gender', type: 'select', required: true, options: GENDERS },
    { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true },
    { name: 'marital_status', label: 'Marital status', type: 'select', required: true, options: opts(MARITAL_STATUSES) },
    { name: 'blood_group', label: 'Blood group', type: 'combobox', required: true, options: BLOOD_GROUPS },
    { name: 'nationality', label: 'Nationality', required: true, maxLength: 100 },
    { name: 'religion', label: 'Religion', type: 'combobox', required: true, options: ctx.religion(values.religion) },
    { name: 'caste', label: 'Caste', type: 'combobox', options: ctx.caste(values.caste) },
    { name: 'sub_caste', label: 'Sub-caste', maxLength: 100 },
    { name: 'category', label: 'Category', type: 'combobox', options: ctx.category(values.category) },
    { name: 'aadhar_no', label: 'Aadhaar number', inputMode: 'numeric', maxLength: 12, validators: [digits(12, 'Aadhar Card number')] },
    { name: 'medical_conditions', label: 'Medical conditions', type: 'textarea', wide: true },
  ];
  const contact: FieldDef[] = [
    { name: 'mobile_number', label: 'Mobile number', required: true, inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Mobile number')] },
    { name: 'alternate_contact_number', label: 'Alternate number', inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Alternate contact number')] },
    { name: 'permanent_address', label: 'Permanent address', type: 'textarea', required: true, wide: true },
    { name: 'current_address', label: 'Current address', type: 'textarea', required: true, wide: true },
    { name: 'pincode', label: 'PIN code', inputMode: 'numeric', maxLength: 6, validators: [digits(6, 'Pincode')] },
  ];
  const professional: FieldDef[] = [
    { name: 'role', label: 'Role', type: 'select', required: true, options: opts(TEACHER_ROLES), hint: 'Only one Principal per school.' },
    { name: 'designation', label: 'Designation', type: 'select', required: true, options: opts(DESIGNATIONS) },
    { name: 'employment_type', label: 'Employment type', type: 'select', required: true, options: opts(EMPLOYMENT_TYPES) },
    { name: 'joining_date', label: 'Joining date', type: 'date' },
    { name: 'highest_qualification', label: 'Highest qualification', required: true, maxLength: 255 },
    { name: 'specialization', label: 'Specialization', required: true, maxLength: 255 },
    { name: 'university_name', label: 'University', required: true, maxLength: 255 },
    { name: 'passing_year', label: 'Passing year', required: true, inputMode: 'numeric', maxLength: 4, validators: [digits(4, 'Passing year')] },
    { name: 'total_experience', label: 'Experience (years)', required: true, inputMode: 'numeric', validators: [wholeNumber] },
    { name: 'previous_school', label: 'Previous school', maxLength: 255 },
    { name: 'previous_designation', label: 'Previous designation', maxLength: 255 },
    { name: 'previous_school_release_date', label: 'Released from previous school', type: 'date' },
    { name: 'no_sick_leave', label: 'Sick leave days', inputMode: 'numeric', validators: [wholeNumber], hint: 'Current balance.' },
    { name: 'no_casual_leave', label: 'Casual leave days', inputMode: 'numeric', validators: [wholeNumber] },
    { name: 'no_paid_leave', label: 'Paid leave days', inputMode: 'numeric', validators: [wholeNumber] },
  ];
  const account: FieldDef[] = [
    { name: 'teacher_photo', label: 'Photo', type: 'file', accept: 'image/*' },
    { name: 'pan_card', label: 'PAN card', type: 'file', accept: 'image/*,.pdf' },
    ...(showLogin
      ? ([
          {
            name: 'username',
            label: 'Login username',
            required: ctx.isNew,
            maxLength: 150,
            hint: ctx.isNew ? 'The teacher signs in to the app with this.' : 'This teacher has no login yet. Fill both to create one.',
            check: (v: string, all: Record<string, string>) => (!ctx.isNew && !!v !== !!all.password ? 'Enter both username and password.' : null),
          },
          { name: 'password', label: 'Password', type: 'password', required: ctx.isNew },
        ] as FieldDef[])
      : []),
  ];
  return [
    { key: 'personal', title: 'Personal', fields: personal },
    { key: 'contact', title: 'Contact', fields: contact },
    { key: 'professional', title: 'Professional', fields: professional },
    { key: 'account', title: 'Photo & login', description: 'Certificates and bank documents are uploaded on the teacher page (Documents tab).', fields: account },
  ];
}

export const TEACHER_DEFAULTS: Record<string, string> = {
  gender: 'Male',
  marital_status: 'Single',
  role: 'Teacher',
  designation: 'Teacher',
  employment_type: 'Full-Time',
  nationality: 'Indian',
  no_sick_leave: '0',
  no_casual_leave: '0',
  no_paid_leave: '0',
};

export function teacherToValues(t: Teacher | null): Record<string, string> {
  if (!t) return { ...TEACHER_DEFAULTS };
  const values: Record<string, string> = {};
  const sections = teacherSections({}, { isNew: false, hasLogin: true, religion: () => [], caste: () => [], category: () => [] });
  for (const f of sections.flatMap((s) => s.fields)) if (f.type !== 'file') values[f.name] = str(t[f.name]);
  return values;
}

/** Fields that must not be sent as "" (dates and numbers). */
export const TEACHER_NULLABLE = ['joining_date', 'previous_school_release_date', 'no_sick_leave', 'no_casual_leave', 'no_paid_leave'];
