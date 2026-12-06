import { describe, expect, it } from 'vitest';
import { emptyLecture, lectureErrors, toLecture } from './lectureRules';

describe('daily log lectures', () => {
  it('requires a lecture number and subject, and no repeated numbers', () => {
    const a = { ...emptyLecture('1'), subject: '4' };
    const b = { ...emptyLecture('1'), subject: '' };
    const c = { ...emptyLecture('x'), subject: '5' };
    const errors = lectureErrors([a, b, c]);
    expect(errors[a.key].lec_no).toMatch(/twice/);
    expect(errors[b.key].subject).toMatch(/subject/);
    expect(errors[c.key].lec_no).toMatch(/number/);
    expect(lectureErrors([{ ...emptyLecture('2'), subject: '1' }])).toEqual({});
  });
  it('builds the backend lecture, keeping the id and dropping the reason when not off', () => {
    const d = { ...emptyLecture('3'), id: 9, subject: '4', chapter: ' Fractions ', reason: 'x' };
    expect(toLecture(d, 1)).toMatchObject({ id: 9, school: 1, lec_no: 3, subject: 4, chapter: 'Fractions', reason: null, is_off: false, class_name: null });
    expect(toLecture({ ...d, is_off: true }, 1).reason).toBe('x');
    expect('id' in toLecture({ ...d, id: undefined }, 1)).toBe(false);
  });
});
