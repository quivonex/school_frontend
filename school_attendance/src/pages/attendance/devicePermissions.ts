/** Camera and location helpers with readable error messages (asked only when the user acts). */

export function cameraErrorMessage(err: unknown): string {
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  if (typeof window !== 'undefined' && !window.isSecureContext) return 'The camera only works on a secure (https) page. Use "Choose a photo" instead.';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission was denied. Allow the camera in the browser settings, or choose a photo instead.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device. Choose a photo instead.';
    case 'NotReadableError':
      return 'The camera is being used by another app. Close it and try again.';
    default:
      return 'The camera could not be started. Choose a photo instead.';
  }
}

export function locationErrorMessage(err: GeolocationPositionError | { code: number } | null): string {
  switch (err?.code) {
    case 1:
      return 'Location permission was denied. You can still continue without your location.';
    case 2:
      return 'Your location is not available right now.';
    case 3:
      return 'Getting your location took too long.';
    default:
      return 'Your location could not be read.';
  }
}

/** "lat,lng (±accuracy m)" for the location text field of the teacher attendance record. */
export function formatLocation(p: { latitude: number; longitude: number; accuracy?: number }): string {
  const acc = p.accuracy ? ` (±${Math.round(p.accuracy)} m)` : '';
  return `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}${acc}`;
}

/** One location reading; rejects with a readable message. */
export function readLocation(timeoutMs = 10_000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return reject(new Error('This browser cannot share a location.'));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(formatLocation(pos.coords)),
      (err) => reject(new Error(locationErrorMessage(err))),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
