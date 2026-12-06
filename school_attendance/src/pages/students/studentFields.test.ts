import { describe, expect, it } from 'vitest';
import { CREATE_FIELDS, studentSections } from './studentFields';

const ctx = (isNew: boolean, hasLogin = false) => ({
  isNew,
  hasLogin,
  yearOptions: [{ value: '2026-2027', label: '2026-2027' }],
  standardOptions: (year: string) => (year ? [{ value: '5', label: '5' }] : []),
  divisionOptions: (standard: string) => (standard === '5' ? [{ value: 'A', label: 'A' }] : []),
  stateOptions: [],
  religion: () => [],
  caste: () => [],
  category: () => [],
});
const all = (values: Record<string, string>, c = ctx(true)) => studentSections(values, () => undefined, c).flatMap((s) => s.fields);

describe('student form', () => {
  it('has five steps', () => {
    expect(studentSections({}, () => undefined, ctx(true)).map((s) => s.key)).toEqual(['personal', 'family', 'address', 'academic', 'documents']);
  });
  it('makes standard depend on the year and division on the standard', () => {
    const standard = (v: Record<string, string>) => all(v).find((f) => f.name === 'standard')!.options!;
    const division = (v: Record<string, string>) => all(v).find((f) => f.name === 'division')!.options!;
    expect(standard({})).toHaveLength(0);
    expect(standard({ academic_year: '2026-2027' })).toHaveLength(1);
    expect(division({ academic_year: '2026-2027', standard: '5' }).map((o) => o.value)).toEqual(['A']);
  });
  it('asks for a login on create, and on edit only when the student has none', () => {
    expect(all({}).some((f) => f.name === 'username')).toBe(true);
    expect(all({}, ctx(false, true)).some((f) => f.name === 'username')).toBe(false);
    expect(all({}, ctx(false, false)).some((f) => f.name === 'username')).toBe(true);
  });
  it('create fields include the login and class keys the create view reads', () => {
    for (const k of ['username', 'password', 'standard', 'division', 'academic_year', 'aadhar_card_number']) expect(CREATE_FIELDS).toContain(k);
  });
});
