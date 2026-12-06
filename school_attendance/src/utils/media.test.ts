import { describe, expect, it } from 'vitest';
import { mediaUrl } from './media';

describe('mediaUrl', () => {
  it('keeps absolute URLs and resolves media paths on the API origin', () => {
    expect(mediaUrl('https://s3.example.com/a.png')).toBe('https://s3.example.com/a.png');
    expect(mediaUrl('blob:http://x/1')).toBe('blob:http://x/1');
    expect(mediaUrl('/media/a.png')).toMatch(/^https?:\/\/[^/]+\/media\/a\.png$/);
    expect(mediaUrl('')).toBeNull();
    expect(mediaUrl(null)).toBeNull();
  });
});
