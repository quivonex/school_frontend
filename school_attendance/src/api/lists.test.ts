import { beforeEach, describe, expect, it } from 'vitest';
import type { AxiosAdapter } from 'axios';
import { http } from './client';
import { compact, first, listOrEmpty, toArray } from './lists';
import { setupApi } from './setup';
import { profilesFor } from './users';
import { tokenStorage } from '@/auth/tokenStorage';

/** Fake transport: answers by URL (tests the API layer's own handling only). */
let routes: Record<string, { status: number; data: unknown }>;
let bodies: Record<string, unknown>;
const adapter: AxiosAdapter = async (config) => {
  const reply = routes[String(config.url)];
  if (!reply) throw new Error(`Unexpected ${config.url}`);
  bodies[String(config.url)] = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
  return { data: reply.data, status: reply.status, statusText: '', headers: {}, config };
};

beforeEach(() => {
  routes = {};
  bodies = {};
  http.defaults.adapter = adapter;
  tokenStorage.clear();
});

describe('list helpers', () => {
  it('turns the backend 404 "no records" reply into an empty list', async () => {
    routes['school/list/period/'] = { status: 404, data: { error: 'No Period records found.' } };
    expect(await listOrEmpty('school/list/period/', { school: 1 })).toEqual([]);
  });

  it('does not hide an unknown API URL or missing school', async () => {
    for (const data of [{ detail: 'Not found.' }, { error: 'School not found' }, '<html>Not Found</html>']) {
      routes['school/list/period/'] = { status: 404, data };
      await expect(listOrEmpty('school/list/period/')).rejects.toBeInstanceOf(Error);
    }
  });

  it('reads nested results and refuses a metadata-only object', async () => {
    routes['school/list/period/'] = { status: 200, data: { data: { results: [{ id: 1 }] } } };
    expect(await listOrEmpty('school/list/period/')).toEqual([{ id: 1 }]);
    routes['school/list/period/'] = { status: 200, data: { message: 'ok' } };
    await expect(listOrEmpty('school/list/period/')).rejects.toBeInstanceOf(Error);
  });

  it('still throws on other errors', async () => {
    routes['school/list/period/'] = { status: 400, data: { error: 'School ID is required' } };
    await expect(listOrEmpty('school/list/period/', {})).rejects.toBeInstanceOf(Error);
  });

  it('toArray / first / compact', () => {
    expect(toArray(null)).toEqual([]);
    expect(toArray({ id: 1 })).toEqual([{ id: 1 }]);
    expect(first([{ id: 2 }])).toEqual({ id: 2 });
    expect(compact({ a: '', b: 'x', c: null, d: 0 })).toEqual({ b: 'x', d: 0 });
  });
});

describe('school isolation in lists without a school parameter', () => {
  it('keeps only the selected school (super admin gets every school)', async () => {
    routes['marksheet/year_retrieveAll/'] = {
      status: 200,
      data: { status: 'success', data: [{ id: 1, school: 3, year_range: '2025-2026' }, { id: 2, school: 4, year_range: '2025-2026' }] },
    };
    const years = await setupApi.years(3);
    expect(years.map((y) => y.id)).toEqual([1]);
  });

  it('filters periods and sends the school id', async () => {
    routes['school/list/period/'] = { status: 200, data: { message: 'ok', data: [{ id: 5, school: 2 }, { id: 6, school: 9 }] } };
    const periods = await setupApi.periods(2);
    expect(periods.map((p) => p.id)).toEqual([5]);
    expect(bodies['school/list/period/']).toEqual({ school: 2 });
  });

  it('filters staff profiles to the chosen school', async () => {
    routes['staff/staff/list/'] = { status: 200, data: { status: true, data: [{ id: 1, school: 2, user: null }, { id: 2, school: 7, user: null }] } };
    expect((await profilesFor('STAFF', 2)).map((p) => p.id)).toEqual([1]);
  });

  it('uses school_id for teacher profiles', async () => {
    routes['teacher_profile/teachers-by-school/'] = { status: 404, data: { message: 'No teachers found for the given school ID' } };
    expect(await profilesFor('TEACHER', 4)).toEqual([]);
    expect(bodies['teacher_profile/teachers-by-school/']).toEqual({ school_id: 4 });
  });
});
