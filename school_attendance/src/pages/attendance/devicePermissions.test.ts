import { describe, expect, it } from 'vitest';
import { cameraErrorMessage, formatLocation, locationErrorMessage } from './devicePermissions';

describe('device permissions', () => {
  it('explains a denied or missing camera', () => {
    const denied = new Error('x');
    denied.name = 'NotAllowedError';
    const missing = new Error('x');
    missing.name = 'NotFoundError';
    const insecure = typeof window !== 'undefined' && !window.isSecureContext;
    expect(cameraErrorMessage(denied)).toMatch(insecure ? /secure/ : /denied/);
    expect(cameraErrorMessage(missing)).toMatch(insecure ? /secure/ : /No camera/);
  });

  it('explains location errors by code', () => {
    expect(locationErrorMessage({ code: 1 })).toMatch(/denied/);
    expect(locationErrorMessage({ code: 2 })).toMatch(/not available/);
    expect(locationErrorMessage({ code: 3 })).toMatch(/too long/);
    expect(locationErrorMessage(null)).toMatch(/could not/);
  });

  it('formats a position for the location field', () => {
    expect(formatLocation({ latitude: 18.5204303, longitude: 73.8567437, accuracy: 12.4 })).toBe('18.520430,73.856744 (±12 m)');
    expect(formatLocation({ latitude: 1, longitude: 2 })).toBe('1.000000,2.000000');
  });
});
