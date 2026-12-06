import { describe, expect, it } from 'vitest';
import { canSeeItem, findNavItem, navigationFor } from './navigation';

const keys = (role: Parameters<typeof navigationFor>[0], tabs: string[] | null = null) =>
  navigationFor(role, tabs).flatMap((g) => g.items.map((i) => i.key));

describe('batch 2 navigation', () => {
  it('super admin sees platform, setup, masters and user management', () => {
    expect(keys('SUPERADMIN')).toEqual(
      expect.arrayContaining(['trusts', 'schools', 'school-admins', 'academic-years', 'states', 'districts', 'talukas', 'castes', 'create-user', 'password-reset', 'role-access', 'tab-access']),
    );
  });

  it('school admin sees setup and school masters but not trusts or geography masters', () => {
    const admin = keys('ADMIN');
    expect(admin).toEqual(expect.arrayContaining(['schools', 'school-admins', 'academic-years', 'time-master', 'castes', 'create-user', 'password-reset']));
    expect(admin).not.toContain('trusts');
    expect(admin).not.toContain('states');
  });

  it('teachers, staff, students and drivers do not see setup or user management', () => {
    for (const role of ['TEACHER', 'STAFF', 'STUDENT', 'DRIVER'] as const) {
      const list = keys(role);
      for (const key of ['trusts', 'academic-years', 'create-user', 'tab-access', 'castes']) expect(list).not.toContain(key);
    }
  });

  it('role tab access can only hide modules, never add them', () => {
    const limited = keys('TEACHER', ['homework']);
    expect(limited).toEqual(expect.arrayContaining(['dashboard', 'profile', 'privacy', 'homework']));
    expect(limited).not.toContain('exams');
    expect(canSeeItem('TEACHER', findNavItem('trusts')!, ['trusts'])).toBe(false);
  });
});

describe('batch 3 navigation', () => {
  it('follows the 7-batch plan', async () => {
    const { CURRENT_BATCH } = await import('./navigation');
    expect(CURRENT_BATCH).toBe(7);
    for (const key of ['students', 'admissions', 'teachers', 'staff', 'classrooms', 'events']) expect(findNavItem(key)!.batch).toBe(3);
    for (const key of ['subjects', 'timetable', 'homework', 'exams', 'daily-log']) expect(findNavItem(key)!.batch).toBe(4);
    for (const key of ['student-attendance', 'teacher-attendance', 'leave', 'holidays', 'fees']) expect(findNavItem(key)!.batch).toBe(5);
    for (const key of ['transport', 'library', 'inventory', 'mess', 'front-office', 'communication', 'college']) expect(findNavItem(key)!.batch).toBe(6);
    expect(findNavItem('audit')!.batch).toBe(7);
  });

  it('shows the people modules to school staff roles, and events to students', () => {
    expect(keys('ADMIN')).toEqual(expect.arrayContaining(['students', 'admissions', 'teachers', 'staff', 'classrooms', 'events']));
    expect(keys('TEACHER')).toEqual(expect.arrayContaining(['students', 'classrooms', 'events']));
    const student = keys('STUDENT');
    expect(student).toContain('events');
    for (const key of ['students', 'admissions', 'teachers', 'staff', 'classrooms']) expect(student).not.toContain(key);
    expect(keys('DRIVER')).not.toContain('events');
  });
});

describe('batch 4 navigation', () => {
  it('shows academics to staff, and timetable / homework / exams (not subjects or daily log) to students', () => {
    expect(keys('ADMIN')).toEqual(expect.arrayContaining(['subjects', 'timetable', 'homework', 'exams', 'daily-log']));
    expect(keys('TEACHER')).toEqual(expect.arrayContaining(['subjects', 'timetable', 'homework', 'exams', 'daily-log']));
    const student = keys('STUDENT');
    expect(student).toEqual(expect.arrayContaining(['timetable', 'homework', 'exams']));
    expect(student).not.toContain('subjects');
    expect(student).not.toContain('daily-log');
    for (const key of ['subjects', 'timetable', 'homework', 'exams', 'daily-log']) expect(keys('DRIVER')).not.toContain(key);
  });
});

describe('saved tab access after the batch 4 split', () => {
  it('a tab list allowing the old "homework" item also allows subjects and timetable', () => {
    const tabs = ['homework', 'exams'];
    const visible = navigationFor('TEACHER', tabs).flatMap((g) => g.items.map((i) => i.key));
    expect(visible).toEqual(expect.arrayContaining(['subjects', 'timetable', 'homework', 'exams']));
    const without = navigationFor('TEACHER', ['exams']).flatMap((g) => g.items.map((i) => i.key));
    expect(without).not.toContain('subjects');
    expect(without).not.toContain('timetable');
  });
});

describe('batch 5 navigation', () => {
  it('shows attendance, leave, holidays and fees to admins and teachers', () => {
    for (const role of ['ADMIN', 'TEACHER'] as const) expect(keys(role)).toEqual(expect.arrayContaining(['student-attendance', 'teacher-attendance', 'leave', 'holidays', 'fees']));
  });

  it('gives students their own attendance, leave, holidays and fees, but not teacher attendance', () => {
    const student = keys('STUDENT');
    expect(student).toEqual(expect.arrayContaining(['student-attendance', 'leave', 'holidays', 'fees']));
    expect(student).not.toContain('teacher-attendance');
  });

  it('keeps these modules away from drivers', () => {
    const driver = keys('DRIVER');
    for (const key of ['student-attendance', 'teacher-attendance', 'leave', 'holidays', 'fees']) expect(driver).not.toContain(key);
  });

  it('a saved tab list allowing "leave" also allows the holiday calendar', () => {
    expect(keys('TEACHER', ['leave'])).toEqual(expect.arrayContaining(['leave', 'holidays']));
    expect(keys('TEACHER', ['fees'])).not.toContain('holidays');
  });
});

describe('batch 6 navigation', () => {
  it('shows every operations module to admins', () => {
    expect(keys('ADMIN')).toEqual(expect.arrayContaining(['transport', 'library', 'inventory', 'mess', 'front-office', 'communication', 'college']));
  });

  it('gives drivers transport only', () => {
    const driver = keys('DRIVER');
    expect(driver).toContain('transport');
    for (const key of ['library', 'inventory', 'mess', 'front-office', 'communication', 'college']) expect(driver).not.toContain(key);
  });

  it('gives students the library catalogue, mess menu, notices and their own transport, but no office modules', () => {
    const student = keys('STUDENT');
    expect(student).toEqual(expect.arrayContaining(['library', 'mess', 'communication']));
    expect(student).toContain('transport'); // "My transport": own vehicle, route and last position
    for (const key of ['inventory', 'front-office', 'college']) expect(student).not.toContain(key);
  });

  it('a saved tab list allowing "inventory" also allows the mess menu', () => {
    expect(keys('STAFF', ['inventory'])).toEqual(expect.arrayContaining(['inventory', 'mess']));
    expect(keys('STAFF', ['library'])).not.toContain('mess');
  });
});
