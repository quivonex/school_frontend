/**
 * Field definitions for the admission form (student_addmission.Admission) and the brochure /
 * enquiry application (school_brochure.AdmissionBrochure). Rules are copied from the models.
 * The same sections are used by the staff screens and by the public pages (no login), where
 * the school master lists are not available, so those fields fall back to free text.
 */
import type { FieldDef } from '@/components/form/EntityForm';
import type { FormSection } from '@/components/form/SteppedForm';
import type { ComboOption } from '@/components/ui';
import { ADMISSION_TYPES, type AdmissionForm, type Brochure } from '@/api/admissions';
import { BLOOD_GROUPS, GENDERS, YES_NO } from '@/hooks/useSchoolData';
import { decimal, email, pattern } from '@/utils/validators';
import { str } from '@/utils/format';

const digits = (n: number, label: string) => pattern(new RegExp(`^\\d{${n}}$`), `${label} must be exactly ${n} digits.`);
const phone = pattern(/^\d{10,15}$/, 'Enter 10 to 15 digits.');

export interface AdmissionContext {
  /** Empty lists mean free text (public pages). */
  religion?: ComboOption[];
  caste?: ComboOption[];
  category?: ComboOption[];
  yearOptions?: ComboOption[];
  standardOptions?: ComboOption[];
  isNew: boolean;
}

/** Combobox when options exist, text input otherwise. */
function pick(name: string, label: string, options: ComboOption[] | undefined, extra: Partial<FieldDef> = {}): FieldDef {
  return options && options.length ? { name, label, type: 'combobox', options, ...extra } : { name, label, maxLength: 50, ...extra };
}

const FILE_ACCEPT = 'image/*,.pdf';

export const ADMISSION_FILES = [
  'student_photo',
  'birth_certificate',
  'student_aadhar',
  'parent_aadhar',
  'transfer_certificate',
  'marksheet',
  'caste_certificate',
  'income_certificate',
  'ration_card',
  'rte_document',
  'medical_certificate',
  'parent_signature',
] as const;

export function admissionSections(values: Record<string, string>, setValue: (n: string, v: string) => void, ctx: AdmissionContext): FormSection[] {
  return [
    {
      key: 'student',
      title: 'Student',
      fields: [
        { name: 'first_name', label: 'First name', required: true, maxLength: 100 },
        { name: 'middle_name', label: 'Middle name', maxLength: 100 },
        { name: 'last_name', label: 'Last name', required: true, maxLength: 100 },
        { name: 'gender', label: 'Gender', type: 'select', required: true, options: GENDERS },
        { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true },
        { name: 'birth_place', label: 'Place of birth', required: true, maxLength: 255 },
        { name: 'blood_group', label: 'Blood group', type: 'combobox', options: BLOOD_GROUPS },
        { name: 'nationality', label: 'Nationality', maxLength: 50 },
        { name: 'mother_tongue', label: 'Mother tongue', maxLength: 50 },
        pick('religion', 'Religion', ctx.religion),
        pick('caste', 'Caste', ctx.caste),
        pick('category', 'Category', ctx.category),
        { name: 'aadhar_card_number', label: 'Aadhaar number', required: true, inputMode: 'numeric', maxLength: 12, validators: [digits(12, 'Aadhar number')] },
        { name: 'disability', label: 'Disability', type: 'select', options: YES_NO, onValueChange: (v) => v === 'No' && setValue('type_of_disability', '') },
        { name: 'type_of_disability', label: 'Type of disability', maxLength: 255, hidden: values.disability !== 'Yes' },
      ],
    },
    {
      key: 'family',
      title: 'Parents & guardian',
      fields: [
        { name: 'parent_full_name', label: "Father's / parent's full name", required: true, maxLength: 255 },
        { name: 'mother_full_name', label: "Mother's full name", required: true, maxLength: 255 },
        { name: 'parent_mobile', label: 'Parent mobile', required: true, inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Mobile number')] },
        { name: 'parent_email', label: 'Parent e-mail', type: 'email', required: true, validators: [email] },
        { name: 'parent_occupation', label: 'Parent occupation', maxLength: 100 },
        { name: 'parent_education', label: 'Parent education', maxLength: 100 },
        { name: 'mother_occupation', label: 'Mother occupation', maxLength: 100 },
        { name: 'annual_income', label: 'Annual family income (₹)', inputMode: 'decimal', validators: [decimal] },
        { name: 'guardian_full_name', label: 'Guardian name', maxLength: 255 },
        { name: 'guardian_relation', label: 'Guardian relation', maxLength: 100 },
        { name: 'guardian_mobile', label: 'Guardian mobile', inputMode: 'numeric', maxLength: 10, validators: [digits(10, 'Mobile number')] },
        { name: 'guardian_occupation', label: 'Guardian occupation', maxLength: 100 },
        { name: 'guardian_education', label: 'Guardian education', maxLength: 100 },
        {
          name: 'ex_army_person_in_family',
          label: 'Ex-army person in family',
          type: 'select',
          options: YES_NO,
          onValueChange: (v) => {
            if (v === 'No') {
              setValue('ex_army_person_name', '');
              setValue('ex_army_person_relation', '');
            }
          },
        },
        { name: 'ex_army_person_name', label: 'Ex-army person name', maxLength: 255, hidden: values.ex_army_person_in_family !== 'Yes' },
        { name: 'ex_army_person_relation', label: 'Relation', maxLength: 100, hidden: values.ex_army_person_in_family !== 'Yes' },
      ],
    },
    {
      key: 'address',
      title: 'Address',
      fields: [
        { name: 'parent_address', label: 'Address', type: 'textarea', required: true, wide: true },
        { name: 'state', label: 'State', maxLength: 100 },
        { name: 'pin_code', label: 'PIN code', required: true, inputMode: 'numeric', maxLength: 6, validators: [digits(6, 'Pin code')] },
        { name: 'guardian_address', label: 'Guardian address', type: 'textarea', wide: true },
      ],
    },
    {
      key: 'admission',
      title: 'Admission & previous school',
      fields: [
        ctx.standardOptions?.length
          ? { name: 'class_for_admission', label: 'Class for admission', type: 'combobox', required: true, options: ctx.standardOptions }
          : { name: 'class_for_admission', label: 'Class for admission', required: true, maxLength: 50 },
        ctx.yearOptions?.length
          ? { name: 'academic_year', label: 'Academic year', type: 'combobox', required: true, options: ctx.yearOptions }
          : { name: 'academic_year', label: 'Academic year', required: true, maxLength: 10, placeholder: '2026-2027' },
        {
          name: 'admission_type',
          label: 'Admission type',
          type: 'select',
          required: true,
          options: ADMISSION_TYPES.map((t) => ({ value: t, label: t })),
          onValueChange: (v) => v !== 'RTE' && setValue('rte_number', ''),
        },
        { name: 'rte_eligibility', label: 'Eligible for RTE', type: 'checkbox' },
        { name: 'rte_number', label: 'RTE number', maxLength: 20, hidden: values.admission_type !== 'RTE' && values.rte_eligibility !== 'true' },
        { name: 'previous_school_name', label: 'Previous school', maxLength: 255 },
        {
          name: 'previous_school_type',
          label: 'Previous school type',
          type: 'select',
          options: ['Private', 'Public', 'Government', 'Other'].map((v) => ({ value: v, label: v })),
        },
        { name: 'last_class_attended', label: 'Last class attended', maxLength: 50 },
        { name: 'Grade_of_last_class', label: 'Grade of last class', maxLength: 2, upper: true },
        { name: 'percentage_of_last_class', label: 'Percentage of last class', inputMode: 'decimal', validators: [decimal] },
        { name: 'medium_of_instruction', label: 'Medium of instruction', maxLength: 50 },
      ],
    },
    {
      key: 'documents',
      title: 'Documents',
      description: ctx.isNew ? 'Images or PDF. You can also bring these to the school office.' : 'Choose a file only to replace the stored one.',
      fields: ADMISSION_FILES.map((name) => ({
        name,
        label: name === 'student_photo' ? 'Student photo' : name.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
        type: 'file' as const,
        accept: name === 'student_photo' ? 'image/*' : FILE_ACCEPT,
        hidden: (name === 'rte_document' && values.admission_type !== 'RTE' && values.rte_eligibility !== 'true') || (name === 'medical_certificate' && values.disability !== 'Yes'),
      })),
    },
  ];
}

export const EMPTY_ADMISSION: Record<string, string> = { disability: 'No', ex_army_person_in_family: 'No', previous_school_type: 'Other', rte_eligibility: 'false', nationality: 'Indian' };

export function admissionToValues(form: AdmissionForm | null): Record<string, string> {
  if (!form) return { ...EMPTY_ADMISSION };
  const values: Record<string, string> = {};
  for (const section of admissionSections({}, () => undefined, { isNew: false })) {
    for (const field of section.fields) if (field.type !== 'file') values[field.name] = field.type === 'checkbox' ? String(Boolean(form[field.name])) : str(form[field.name]);
  }
  return { ...EMPTY_ADMISSION, ...Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '')) };
}

/** Stored file URLs, from the *_url fields of AdmissionFormSerializer. */
export function admissionFileUrls(form: AdmissionForm | null): Record<string, string | null> {
  const urls: Record<string, string | null> = {};
  for (const name of ADMISSION_FILES) urls[name] = form ? ((form[`${name}_url`] as string | null) ?? (form[name] as string | null) ?? null) : null;
  return urls;
}

/** Brochure (enquiry) application, school_brochure.AdmissionBrochure. */
export const BROCHURE_FILES = ['student_photo', 'last_year_marksheet', 'transfer_certificate', 'parent_signature'] as const;

export function brochureSections(ctx: AdmissionContext): FormSection[] {
  return [
    {
      key: 'student',
      title: 'Student',
      fields: [
        { name: 'first_name', label: 'First name', required: true, maxLength: 100 },
        { name: 'middle_name', label: 'Middle name', maxLength: 100 },
        { name: 'last_name', label: 'Last name', required: true, maxLength: 100 },
        { name: 'dob', label: 'Date of birth', type: 'date', required: true },
        { name: 'gender', label: 'Gender', type: 'select', required: true, options: GENDERS },
        { name: 'mother_tongue', label: 'Mother tongue', required: true, maxLength: 50 },
        pick('religion', 'Religion', ctx.religion, { required: true }),
        pick('caste', 'Caste', ctx.caste, { required: true }),
        pick('category', 'Category', ctx.category, { required: true }),
        ctx.standardOptions?.length
          ? { name: 'class_applying_for', label: 'Class applying for', type: 'combobox', required: true, options: ctx.standardOptions }
          : { name: 'class_applying_for', label: 'Class applying for', required: true, maxLength: 50 },
      ],
    },
    {
      key: 'parents',
      title: 'Parents & contact',
      fields: [
        { name: 'parents_full_name', label: "Parent's full name", required: true, maxLength: 255 },
        { name: 'parents_occupation', label: "Parent's occupation", required: true, maxLength: 255 },
        { name: 'contact_number', label: 'Contact number', required: true, inputMode: 'tel', maxLength: 15, validators: [phone] },
        { name: 'alt_contact_number', label: 'Alternate number', inputMode: 'tel', maxLength: 15, validators: [phone] },
        { name: 'email', label: 'E-mail', type: 'email', validators: [email], hint: 'Needed to check the status with an e-mail code.' },
        { name: 'permanent_address', label: 'Permanent address', type: 'textarea', required: true, wide: true },
        { name: 'pin_code', label: 'PIN code', required: true, inputMode: 'numeric', maxLength: 10, validators: [pattern(/^\d{6,10}$/, 'Enter a valid PIN code.')] },
      ],
    },
    {
      key: 'previous',
      title: 'Previous school',
      fields: [
        { name: 'previous_school_name', label: 'Previous school', maxLength: 255 },
        { name: 'previous_standard', label: 'Previous standard', maxLength: 50 },
        { name: 'last_year_percentage', label: 'Last year percentage', inputMode: 'decimal', validators: [pattern(/^\d{1,3}(\.\d{1,2})?$/, 'Enter a percentage, e.g. 82.5.')] },
        { name: 'grade', label: 'Grade', maxLength: 10 },
      ],
    },
    {
      key: 'documents',
      title: 'Documents & declaration',
      fields: [
        { name: 'student_photo', label: 'Student photo', type: 'file', accept: 'image/*' },
        { name: 'last_year_marksheet', label: 'Last year marksheet', type: 'file', accept: FILE_ACCEPT },
        { name: 'transfer_certificate', label: 'Transfer certificate', type: 'file', accept: FILE_ACCEPT },
        { name: 'parent_signature', label: 'Parent signature', type: 'file', accept: 'image/*,.pdf' },
        {
          name: 'confirm_information',
          label: 'I confirm the information given is correct',
          type: 'checkbox',
          wide: true,
          check: (v) => (ctx.isNew && v !== 'true' ? 'Please confirm the information.' : null),
        },
        {
          name: 'agree_to_rules',
          label: 'I agree to the rules of the school',
          type: 'checkbox',
          wide: true,
          check: (v) => (ctx.isNew && v !== 'true' ? 'Please accept the rules.' : null),
        },
      ],
    },
  ];
}

export function brochureToValues(b: Brochure | null): Record<string, string> {
  const values: Record<string, string> = { confirm_information: 'false', agree_to_rules: 'false' };
  if (!b) return values;
  for (const section of brochureSections({ isNew: false }))
    for (const field of section.fields) if (field.type !== 'file') values[field.name] = field.type === 'checkbox' ? String(Boolean(b[field.name])) : str(b[field.name]);
  return values;
}

/** Drops empty strings so optional numbers / dates are not sent as "" (the serializer refuses them). */
export function toPayload(values: Record<string, string>, files: Record<string, File>, keep: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = { ...files };
  for (const [k, v] of Object.entries(values)) if (v !== '' || keep.includes(k)) out[k] = v;
  return out;
}

/** Optional free-text fields: sent as "" on edit so a cleared value is really cleared. */
export function optionalTextKeys(sections: FormSection[], except: string[] = []): string[] {
  return sections
    .flatMap((s) => s.fields)
    .filter((f) => !f.required && (!f.type || f.type === 'text' || f.type === 'textarea' || f.type === 'email') && !f.inputMode?.match(/decimal/) && !except.includes(f.name))
    .map((f) => f.name);
}
