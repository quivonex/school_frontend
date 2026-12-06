import { describe, expect, it } from 'vitest';
import { rulesFrom } from '@/components/form/EntityForm';
import { runValidators } from '@/utils/validators';
import { admissionSections, admissionToValues, brochureSections, brochureToValues, optionalTextKeys, toPayload } from './admissionFields';

const firstError = (fields: ReturnType<typeof brochureSections>[number]['fields'], values: Record<string, string>) => {
  const rules = rulesFrom(fields);
  const out: Record<string, string> = {};
  for (const [name, rule] of Object.entries(rules)) {
    const list = typeof rule === 'function' ? rule(values) : (rule ?? []);
    const msg = runValidators(values[name] ?? '', list);
    if (msg) out[name] = msg;
  }
  return out;
};

describe('admission form fields', () => {
  it('marks the model-required fields as required', () => {
    const fields = admissionSections({}, () => undefined, { isNew: true }).flatMap((s) => s.fields);
    const required = fields.filter((f) => f.required).map((f) => f.name);
    expect(required).toEqual(
      expect.arrayContaining(['first_name', 'last_name', 'date_of_birth', 'gender', 'aadhar_card_number', 'parent_full_name', 'mother_full_name', 'parent_mobile', 'parent_email', 'parent_address', 'pin_code', 'class_for_admission', 'academic_year', 'admission_type', 'birth_place']),
    );
  });

  it('checks Aadhaar, mobile and PIN like the model regexes', () => {
    const fields = admissionSections({}, () => undefined, { isNew: true }).flatMap((s) => s.fields);
    const errors = firstError(fields, { aadhar_card_number: '1234', parent_mobile: '98765', pin_code: '4110', parent_email: 'x' });
    expect(errors.aadhar_card_number).toMatch(/12 digits/);
    expect(errors.parent_mobile).toMatch(/10 digits/);
    expect(errors.pin_code).toMatch(/6 digits/);
    expect(errors.parent_email).toMatch(/e-mail|email/i);
  });

  it('shows RTE and disability fields only when they apply', () => {
    const fields = (v: Record<string, string>) => admissionSections(v, () => undefined, { isNew: true }).flatMap((s) => s.fields);
    const hidden = (v: Record<string, string>, name: string) => fields(v).find((f) => f.name === name)!.hidden;
    expect(hidden({ admission_type: 'General Admission', rte_eligibility: 'false' }, 'rte_number')).toBe(true);
    expect(hidden({ admission_type: 'RTE' }, 'rte_number')).toBe(false);
    expect(hidden({ disability: 'No' }, 'type_of_disability')).toBe(true);
    expect(hidden({ disability: 'Yes' }, 'medical_certificate')).toBe(false);
  });

  it('round-trips a stored form into form values', () => {
    const values = admissionToValues({ id: 1, school: 1, first_name: 'Asha', middle_name: '', last_name: 'Patil', class_for_admission: '5', academic_year: '2026-2027', admission_type: 'RTE', parent_full_name: 'R', parent_mobile: '9876543210', date_of_application: '2026-11-01', rte_eligibility: true, annual_income: null } as never);
    expect(values.first_name).toBe('Asha');
    expect(values.rte_eligibility).toBe('true');
    expect(values.annual_income).toBeUndefined();
    expect(values.disability).toBe('No');
  });
});

describe('brochure (enquiry) fields', () => {
  it('requires both declarations on a new enquiry', () => {
    const fields = brochureSections({ isNew: true }).flatMap((s) => s.fields);
    const errors = firstError(fields, brochureToValues(null));
    expect(errors.confirm_information).toMatch(/confirm/i);
    expect(errors.agree_to_rules).toMatch(/rules/i);
    const ok = firstError(fields, { ...brochureToValues(null), confirm_information: 'true', agree_to_rules: 'true' });
    expect(ok.confirm_information).toBeUndefined();
  });

  it('uses free text for religion / caste / category when no master list is available (public page)', () => {
    const pub = brochureSections({ isNew: true }).flatMap((s) => s.fields).find((f) => f.name === 'religion')!;
    expect(pub.type).toBeUndefined();
    const staff = brochureSections({ isNew: true, religion: [{ value: 'Hindu', label: 'Hindu' }] }).flatMap((s) => s.fields).find((f) => f.name === 'religion')!;
    expect(staff.type).toBe('combobox');
  });
});

describe('payload helpers', () => {
  it('drops empty values unless asked to keep them, and adds files', () => {
    const file = new Blob(['x']) as File;
    expect(toPayload({ a: '1', b: '', c: '' }, { photo: file }, ['c'])).toEqual({ a: '1', c: '', photo: file });
  });
  it('lists optional text fields only (not required, numeric or files)', () => {
    const keys = optionalTextKeys(brochureSections({ isNew: false }));
    expect(keys).toContain('middle_name');
    expect(keys).toContain('alt_contact_number');
    expect(keys).not.toContain('first_name');
    expect(keys).not.toContain('last_year_percentage');
    expect(keys).not.toContain('student_photo');
  });
});
