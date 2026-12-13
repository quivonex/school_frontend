import { SCHOOL_TYPES, type School } from '@/api/schools';
import type { FieldDef } from '@/components/form/EntityForm';
import { str } from '@/utils/format';
import { decimal, email, pattern, url, wholeNumber } from '@/utils/validators';

/** Field rules copied from school_profile.models.schoolDetails (regex validators and required fields). */
export const SCHOOL_SECTIONS: Array<{ title: string; fields: FieldDef[] }> = [
  {
    title: 'School',
    fields: [
      { name: 'school_name', label: 'School name', required: true, maxLength: 255, wide: true },
      {
        name: 'register_number',
        label: 'Register number',
        required: true,
        upper: true,
        maxLength: 100,
        validators: [pattern(/^[A-Z0-9]+$/, 'Register number must be alphanumeric and uppercase.')],
      },
      { name: 'school_type', label: 'School type', type: 'select', required: true, options: SCHOOL_TYPES.map((t) => ({ value: t, label: t })) },
      { name: 'board_name', label: 'Board', maxLength: 100, placeholder: 'e.g. State Board, CBSE' },
      { name: 'school_grade', label: 'Grades', maxLength: 50, placeholder: 'e.g. 1st to 10th' },
      { name: 'principle_name', label: 'Principal name', required: true, maxLength: 255 },
      {
        name: 'school_establish_year',
        label: 'Established (year)',
        required: true,
        inputMode: 'numeric',
        maxLength: 4,
        validators: [wholeNumber, pattern(/^\d{4}$/, 'Enter a 4-digit year.')],
      },
      { name: 'slogan', label: 'Slogan', maxLength: 255, wide: true },
    ],
  },
  {
    title: 'Registration',
    fields: [
      {
        name: 'affilation_number',
        label: 'Affiliation number',
        required: true,
        maxLength: 11,
        inputMode: 'numeric',
        validators: [pattern(/^\d{11}$/, 'Affiliation number must be exactly 11 digits.')],
      },
      {
        name: 'school_index_number',
        label: 'School index number',
        required: true,
        maxLength: 7,
        inputMode: 'numeric',
        validators: [pattern(/^\d{7}$/, 'School index number must be exactly 7 digits.')],
      },
      { name: 'trust', label: 'Trust', type: 'combobox', placeholder: 'Select a trust' },
      { name: 'trust_name', label: 'Trust name (as printed)', required: true, maxLength: 255 },
      { name: 'trust_description', label: 'About the trust', type: 'textarea' },
    ],
  },
  {
    title: 'Contact',
    fields: [
      { name: 'email_id', label: 'E-mail', required: true, validators: [email] },
      { name: 'contact_number', label: 'Contact number', required: true, inputMode: 'tel' },
      { name: 'telephone_number', label: 'Telephone', maxLength: 15, inputMode: 'tel' },
      { name: 'website', label: 'Website', type: 'url', validators: [url], placeholder: 'https://' },
      { name: 'upi_id', label: 'UPI ID', maxLength: 100, placeholder: 'school@bank' },
    ],
  },
  {
    title: 'Location',
    fields: [
      {
        name: 'pin_code',
        label: 'PIN code',
        required: true,
        maxLength: 6,
        inputMode: 'numeric',
        validators: [pattern(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code.')],
      },
      { name: 'location_id', label: 'Locality', type: 'combobox', required: true, placeholder: 'Enter PIN code first' },
      { name: 'country', label: 'Country', disabled: true },
      { name: 'state_name', label: 'State', disabled: true },
      { name: 'district_name', label: 'District', disabled: true },
      { name: 'taluka_name', label: 'Taluka', disabled: true },
      { name: 'latitude', label: 'Latitude', inputMode: 'decimal', validators: [decimal], hint: 'Verify the exact school GPS position; postal coordinates are approximate.' },
      { name: 'longitude', label: 'Longitude', inputMode: 'decimal', validators: [decimal], hint: 'Editable for exact school GPS position.' },
      { name: 'allowed_area', label: 'Allowed area', inputMode: 'numeric', validators: [wholeNumber], hint: 'Numeric code used for attendance location' },
      { name: 'address', label: 'Address', type: 'textarea' },
    ],
  },
  {
    title: 'Timings & status',
    fields: [
      { name: 'school_start_time', label: 'School starts', type: 'time' },
      { name: 'school_end_time', label: 'School ends', type: 'time' },
      { name: 'is_active', label: 'Active', type: 'checkbox', hint: 'Inactive schools stay in the system but are marked inactive.' },
    ],
  },
];

export const SCHOOL_FIELDS: FieldDef[] = SCHOOL_SECTIONS.flatMap((s) => s.fields);

export function schoolToValues(school: School | null): Record<string, string> {
  if (!school) return { school_type: 'Other', is_active: 'true', location_id: '' };
  return { ...Object.fromEntries(SCHOOL_FIELDS.map((f) => [f.name, str(school[f.name as keyof School])])), location_id: str(school.location_id ?? school.location) };
}
