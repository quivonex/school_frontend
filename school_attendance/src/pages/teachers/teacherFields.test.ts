import { describe, expect, it } from 'vitest';
import { teacherSections, teacherToValues } from './teacherFields';
import { staffSections } from '@/pages/staff/staffFields';

const ctx = (isNew: boolean, hasLogin = false) => ({ isNew, hasLogin, religion: () => [], caste: () => [], category: () => [] });
const names = (sections: Array<{ fields: Array<{ name: string }> }>) => sections.flatMap((s) => s.fields.map((f) => f.name));

describe('teacher form', () => {
  it('asks for a login on create and only when missing on edit', () => {
    expect(names(teacherSections({}, ctx(true)))).toContain('username');
    expect(names(teacherSections({}, ctx(false, true)))).not.toContain('username');
    expect(names(teacherSections({}, ctx(false, false)))).toContain('password');
  });
  it('uses the backend spelling middel_name and the model choices', () => {
    const fields = teacherSections({}, ctx(true)).flatMap((s) => s.fields);
    expect(fields.find((f) => f.name === 'middel_name')!.required).toBe(true);
    expect(fields.find((f) => f.name === 'designation')!.options!.map((o) => o.value)).toContain('Assistant Teacher');
    expect(fields.find((f) => f.name === 'employment_type')!.options!.map((o) => o.value)).toEqual(['Full-Time', 'Part-Time', 'Contract']);
  });
  it('fills defaults for a new teacher', () => {
    expect(teacherToValues(null)).toMatchObject({ role: 'Teacher', employment_type: 'Full-Time', marital_status: 'Single' });
  });
});

describe('staff form', () => {
  it('has the staff role choices and document uploads', () => {
    const fields = staffSections({}, ctx(true)).flatMap((s) => s.fields);
    expect(fields.find((f) => f.name === 'role')!.options!.map((o) => o.value)).toContain('Librarian');
    expect(fields.filter((f) => f.type === 'file').map((f) => f.name)).toEqual(['staff_photo', 'pan_card', 'aadhar_card', 'degree_certificate', 'character_certificate']);
  });
});
