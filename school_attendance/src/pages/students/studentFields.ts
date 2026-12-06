import type { FieldDef } from '@/components/form/EntityForm';
import type { FormSection } from '@/components/form/SteppedForm';
import type { ComboOption } from '@/components/ui';
import { BLOOD_GROUPS, GENDERS, YES_NO } from '@/hooks/useSchoolData';
import { email, maxLength, pattern } from '@/utils/validators';
import { str } from '@/utils/format';
import type { Student } from '@/api/students';

/** Fields the create view copies from the request (student_profile.views.StudentProfileCreateView). */
export const CREATE_FIELDS = [
  'school', 'first_name', 'middle_name', 'last_name', 'date_of_birth', 'gender', 'blood_group', 'religion', 'caste',
  'birth_place', 'category', 'aadhar_card_number', 'parent_full_name', 'guardian_full_name', 'parent_mobile',
  'guardian_mobile', 'parent_occupation', 'guardian_occupation', 'parent_education', 'guardian_education',
  'mother_full_name', 'mother_occupation', 'annual_income', 'guardian_relation', 'parent_address', 'guardian_address',
  'state', 'pin_code', 'disability', 'type_of_disability', 'parent_email', 'nationality', 'mother_tongue', 'rte_number',
  'saral_id', 'username', 'password', 'roll_number', 'standard', 'division', 'academic_year',
];

const digits = (n: number, label: string) => pattern(new RegExp(`^\\d{${n}}$`), `${label} must be exactly ${n} digits.`);

export interface StudentFormContext {
  isNew: boolean;
  hasLogin: boolean;
  yearOptions: ComboOption[];
  standardOptions: (year: string) => ComboOption[];
  divisionOptions: (standard: string, year: string) => ComboOption[];
  stateOptions: ComboOption[];
  religion: (current?: string) => ComboOption[];
  caste: (current?: string) => ComboOption[];
  category: (current?: string) => ComboOption[];
}

/** Student form in five steps; rules copied from student_profile.models.StudentProfile. */
export function studentSections(values: Record<string, string>, setValue: (n: string, v: string) => void, ctx: StudentFormContext): FormSection[] {
  const personal: FieldDef[] = [
    { name: 'first_name', label: 'First name', required: true, maxLength: 100 },
    { name: 'middle_name', label: 'Middle name', maxLength: 100 },
    { name: 'last_name', label: 'Last name', required: true, maxLength: 100 },
    { name: 'gender', label: 'Gender', type: 'select', required: true, options: GENDERS },
    { name: 'date_of_birth', label: 'Date of birth', type: 'date' },
    { name: 'birth_place', label: 'Place of birth', maxLength: 100 },
    { name: 'blood_group', label: 'Blood group', type: 'combobox', options: BLOOD_GROUPS },
    { name: 'nationality', label: 'Nationality', maxLength: 50, placeholder: 'Indian' },
    { name: 'mother_tongue', label: 'Mother tongue', maxLength: 50 },
    { name: 'religion', label: 'Religion', type: 'combobox', options: ctx.religion(values.religion) },
    { name: 'caste', label: 'Caste', type: 'combobox', options: ctx.caste(values.caste) },
    { name: 'category', label: 'Category', type: 'combobox', options: ctx.category(values.category) },
    { name: 'aadhar_card_number', label: 'Aadhaar number', required: true, inputMode: 'numeric', maxLength: 12, validators: [digits(12, 'Aadhar number')] },
    { name: 'saral_id', label: 'Saral ID', inputMode: 'numeric', maxLength: 13, validators: [digits(13, 'Saral ID')] },
    { name: 'disability', label: 'Disability', type: 'select', options: YES_NO, onValueChange: (v) => v === 'No' && setValue('type_of_disability', '') },
    { name: 'type_of_disability', label: 'Type of disability', maxLength: 255, hidden: values.disability !== 'Yes' },
    { name: 'sports_cultural_activities', label: 'Sports and cultural activities', type: 'textarea', hidden: ctx.isNew },
  ];

  const family: FieldDef[] = [
    { name: 'parent_full_name', label: "Father's / parent's full name", required: true, maxLength: 255 },
    { name: 'mother_full_name', label: "Mother's full name", required: true, maxLength: 255 },
    { name: 'parent_mobile', label: 'Parent mobile', required: true, inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Mobile number')] },
    {
      name: 'parent_email',
      label: 'Parent e-mail',
      required: true,
      validators: [email],
      hint: 'Used for password reset codes for this student.',
    },
    { name: 'parent_occupation', label: "Parent's occupation", maxLength: 100 },
    { name: 'mother_occupation', label: "Mother's occupation", maxLength: 100 },
    { name: 'parent_education', label: "Parent's education", maxLength: 100 },
    { name: 'annual_income', label: 'Annual family income (₹)', inputMode: 'decimal', validators: [pattern(/^\d+(\.\d{1,2})?$/, 'Enter an amount, e.g. 250000.')] },
    { name: 'parent_aadhar', label: "Parent's Aadhaar number", inputMode: 'numeric', maxLength: 255, hidden: ctx.isNew },
    { name: 'guardian_full_name', label: 'Guardian full name', maxLength: 255 },
    { name: 'guardian_relation', label: 'Guardian relation', maxLength: 100 },
    { name: 'guardian_mobile', label: 'Guardian mobile', inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Mobile number')] },
    { name: 'guardian_occupation', label: "Guardian's occupation", maxLength: 100 },
    { name: 'guardian_education', label: "Guardian's education", maxLength: 100 },
  ];

  const address: FieldDef[] = [
    { name: 'parent_address', label: 'Address', type: 'textarea', required: true },
    { name: 'guardian_address', label: 'Guardian address', type: 'textarea' },
    { name: 'state', label: 'State', type: 'combobox', options: ctx.stateOptions },
    { name: 'pin_code', label: 'PIN code', required: true, inputMode: 'numeric', maxLength: 6, validators: [digits(6, 'Pin code')] },
  ];

  const academic: FieldDef[] = [
    {
      name: 'academic_year',
      label: 'Academic year',
      type: 'combobox',
      required: true,
      options: ctx.yearOptions,
      hint: 'Years that have classrooms. Create classrooms first if the list is empty.',
      onValueChange: () => {
        setValue('standard', '');
        setValue('division', '');
      },
    },
    {
      name: 'standard',
      label: 'Standard',
      type: 'combobox',
      required: true,
      disabled: !values.academic_year,
      options: ctx.standardOptions(values.academic_year),
      onValueChange: () => setValue('division', ''),
    },
    {
      name: 'division',
      label: 'Division',
      type: 'combobox',
      required: true,
      disabled: !values.standard,
      options: ctx.divisionOptions(values.standard, values.academic_year),
    },
    { name: 'roll_number', label: 'Roll number', maxLength: 10, hint: 'Leave empty and use "Roll numbers" on the list to number the class.' },
    { name: 'register_no', label: 'General register number', maxLength: 50 },
    { name: 'admission_date', label: 'Admission date', type: 'date' },
    { name: 'appar_id', label: 'APAAR ID', maxLength: 50 },
    { name: 'PEN_no', label: 'PEN', maxLength: 50 },
    { name: 'u_dise', label: 'U-DISE', maxLength: 50 },
    { name: 'student_id_no', label: 'Student ID number', maxLength: 50 },
    { name: 'u_id_no', label: 'UID number', maxLength: 50 },
    { name: 'rte_number', label: 'RTE number', maxLength: 100 },
    { name: 'last_school_name', label: 'Previous school', maxLength: 255 },
    { name: 'last_standard', label: 'Previous standard', maxLength: 50 },
    { name: 'study_status', label: 'Study status', maxLength: 100, hidden: ctx.isNew },
    { name: 'behaviour', label: 'Behaviour / remarks', type: 'textarea', hidden: ctx.isNew },
    { name: 'school_left_date', label: 'Left school on', type: 'date', hidden: ctx.isNew },
    { name: 'tc_issue_date', label: 'TC issued on', type: 'date', hidden: ctx.isNew },
    { name: 'reason_left_school', label: 'Reason for leaving', type: 'textarea', hidden: ctx.isNew },
    { name: 'is_active', label: 'Active student', type: 'checkbox', hint: 'Inactive students cannot sign in.', hidden: ctx.isNew },
  ];

  const documents: FieldDef[] = [
    { name: 'student_photo', label: 'Photo', type: 'file', accept: 'image/*' },
    { name: 'birth_certificate', label: 'Birth certificate', type: 'file', accept: 'image/*,.pdf' },
    { name: 'medical_certificate', label: 'Medical certificate', type: 'file', accept: 'image/*,.pdf' },
  ];
  if (ctx.isNew || !ctx.hasLogin) {
    documents.push(
      {
        name: 'username',
        label: 'Login username',
        required: ctx.isNew,
        maxLength: 150,
        hint: ctx.isNew ? 'The student signs in with this.' : 'Optional: give this student a login (username and password together).',
        validators: [maxLength(150)],
      },
      {
        name: 'password',
        label: 'Login password',
        type: 'password',
        required: ctx.isNew,
        check: (v, all) => (all.username && !v ? 'Enter a password for the login.' : v && v.length < 8 ? 'Use at least 8 characters.' : null),
      },
    );
  }

  return [
    { key: 'personal', title: 'Personal', description: 'Name, birth and identity.', fields: personal },
    { key: 'family', title: 'Parents & guardian', fields: family },
    { key: 'address', title: 'Address', fields: address },
    { key: 'academic', title: 'Academic', description: 'Class placement and school records.', fields: academic },
    { key: 'documents', title: 'Documents & login', fields: documents },
  ];
}

const FILE_FIELDS = ['student_photo', 'birth_certificate', 'medical_certificate'];

/** Form values from a stored student (files are shown separately as links). */
export function studentToValues(student: Student | null, defaultYear: string): Record<string, string> {
  if (!student) return { gender: '', disability: 'No', nationality: 'Indian', academic_year: defaultYear };
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(student)) {
    if (FILE_FIELDS.includes(key) || typeof value === 'object') continue;
    values[key] = str(value);
  }
  values.password = '';
  return values;
}

/** All form value keys that may be sent on update (no read-only or file keys). */
export function studentUpdateKeys(sections: FormSection[]): string[] {
  return sections.flatMap((s) => s.fields.filter((f) => f.type !== 'file').map((f) => f.name));
}
