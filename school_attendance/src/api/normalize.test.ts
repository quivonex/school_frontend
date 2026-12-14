import { describe, expect, it } from 'vitest';
import { normalizeResponse } from './normalize';

describe('normalizeResponse', () => {
  it('reads the accounts format', () => {
    const r = normalizeResponse(200, { status: 'success', msg: 'Login successful.', data: { a: 1 } });
    expect(r).toMatchObject({ ok: true, message: 'Login successful.', data: { a: 1 } });
  });

  it('treats status false with HTTP 200 as a failure (school_profile style)', () => {
    const r = normalizeResponse(200, { status: false, message: 'Role is required.', data: null, error: 'Missing role' });
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Role is required.');
  });

  it('treats success false as a failure (school_homework style)', () => {
    expect(normalizeResponse(200, { success: false, message: 'Nope' }).ok).toBe(false);
  });

  it('extracts serializer field errors from error, errors or data', () => {
    const a = normalizeResponse(400, { status: 'error', msg: 'Validation failed.', error: { new_password: ['Too short.'] } });
    expect(a.fieldErrors).toEqual({ new_password: 'Too short.' });
    const b = normalizeResponse(400, { message: 'Failed', status: 'error', data: { roll_number: ['Taken.'] } });
    expect(b.fieldErrors).toEqual({ roll_number: 'Taken.' });
    const c = normalizeResponse(400, { username: ['Required.'], non_field_errors: ['Bad pair.'] });
    expect(c.fieldErrors).toEqual({ username: 'Required.', _form: 'Bad pair.' });
  });

  it('reads field errors wrapped in a list (school_profile create / update)', () => {
    const r = normalizeResponse(400, { msg: 'Validation failed', status: 'error', errors: [{ pin_code: ['Pin code must be exactly 6 digits.'] }] });
    expect(r.fieldErrors).toEqual({ pin_code: 'Pin code must be exactly 6 digits.' });
  });

  it('uses the form error instead of a generic "Validation failed."', () => {
    const r = normalizeResponse(400, { status: 'error', msg: 'Validation failed.', error: { non_field_errors: ['Mismatch.'] } });
    expect(r.message).toBe('Mismatch.');
  });

  it('reads machine codes (account_locked, invalid_otp)', () => {
    const r = normalizeResponse(429, { status: 'error', msg: 'Too many failed attempts.', error: 'account_locked' });
    expect(r.code).toBe('account_locked');
    expect(r.message).toBe('Too many failed attempts.');
  });

  it('reads DRF detail errors and falls back to a default message', () => {
    expect(normalizeResponse(403, { detail: 'Your role is not allowed to use this endpoint.' }).message).toBe(
      'Your role is not allowed to use this endpoint.',
    );
    expect(normalizeResponse(500, null).message).toMatch(/server/i);
  });

  it('reads the opt-in pagination block and paginated root lists', () => {
    const a = normalizeResponse(200, { status: 'success', data: [1, 2], pagination: { count: 9, page: 1, page_size: 2, total_pages: 5 } });
    expect(a.pagination).toEqual({ count: 9, page: 1, page_size: 2, total_pages: 5 });
    const b = normalizeResponse(200, { count: 3, page: 2, page_size: 2, total_pages: 2, results: [3] });
    expect(b.data).toEqual([3]);
    expect(b.pagination?.page).toBe(2);
  });

  it('keeps plain list replies', () => {
    expect(normalizeResponse(200, [1, 2, 3]).data).toEqual([1, 2, 3]);
  });

  it('does not take a record in data for field errors', () => {
    const r = normalizeResponse(400, { status: 'error', msg: 'Exists', data: { id: 3, name: 'x' } });
    expect(r.fieldErrors).toEqual({});
  });
});

describe('server error messages', () => {
  it('hides exception text on 5xx but keeps friendly messages', () => {
    expect(normalizeResponse(500, { error: "IntegrityError: NOT NULL constraint failed: library_book.isbn" }).message).toBe(
      'Something went wrong on the server. Please try again later.',
    );
    expect(normalizeResponse(500, '<!DOCTYPE html><html>Server Error</html>').message).toBe('Something went wrong on the server. Please try again later.');
    expect(normalizeResponse(500, { msg: 'An error occurred while creating the route.' }).message).toBe('An error occurred while creating the route.');
  });

  it('has messages for conflict and gateway timeout', () => {
    expect(normalizeResponse(409, null).message).toMatch(/conflicts/);
    expect(normalizeResponse(504, null).message).toMatch(/too long/);
  });

  it('keeps 400 validation text even when it names a field', () => {
    expect(normalizeResponse(400, { msg: 'Quantity must be a valid integer' }).message).toBe('Quantity must be a valid integer');
  });
});


describe('additional response contracts', () => {
  it('extracts details field errors', () => {
    expect(normalizeResponse(400, { error: 'Validation failed', details: { amount_paid: ['Invalid.'] } }).fieldErrors).toEqual({ amount_paid: 'Invalid.' });
  });
  it('unpacks nested pagination', () => {
    const r = normalizeResponse(200, { data: { results: [{ id: 1 }], pagination: { count: 1, page: 1, page_size: 10, total_pages: 1 } } });
    expect(r.data).toEqual([{ id: 1 }]);
    expect(r.pagination?.count).toBe(1);
  });
  it('rejects an HTML success page', () => {
    expect(normalizeResponse(200, '<html>SPA fallback</html>').ok).toBe(false);
  });
});
