import { describe, expect, it } from 'vitest';
import { isLocalHost } from './network.js';

describe('isLocalHost', () => {
  it('detects local hostnames', () => {
    expect(isLocalHost('localhost')).toBe(true);
    expect(isLocalHost('127.0.0.1')).toBe(true);
    expect(isLocalHost('192.168.4.224')).toBe(false);
  });
});
