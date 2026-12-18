import { describe, expect, it } from 'vitest';
import {
  normalizeHostname,
  normalizeOrigin,
  resolveAllowedHosts,
  validateRequestHeaders,
} from '@/http-security';

describe('HTTP request security', () => {
  it.each([
    'localhost@evil.example',
    'localhost/path',
    'localhost\\@evil.example',
    'localhost, evil.example',
    '[::1',
  ])('rejects malformed or lookalike Host value %s', (value) => {
    expect(normalizeHostname(value)).toBeUndefined();
  });

  it('normalizes case, ports, trailing dots, and IPv6 without substring matching', () => {
    const allowed = resolveAllowedHosts('127.0.0.1');
    expect(validateRequestHeaders('LOCALHOST:3000', undefined, allowed, new Set())).toBeNull();
    expect(validateRequestHeaders('127.0.0.1.:8080', undefined, allowed, new Set())).toBeNull();
    expect(validateRequestHeaders('[::1]:3000', undefined, allowed, new Set())).toBeNull();
    expect(validateRequestHeaders('localhost.evil', undefined, allowed, new Set())).toBe('host');
    expect(validateRequestHeaders('127.0.0.1.evil.example', undefined, allowed, new Set())).toBe(
      'host',
    );
  });

  it('accepts only configured exact origins', () => {
    const hosts = resolveAllowedHosts('127.0.0.1');
    const origins = new Set(['https://proxy.example']);
    expect(validateRequestHeaders('localhost', 'https://proxy.example', hosts, origins)).toBeNull();
    expect(validateRequestHeaders('localhost', 'https://proxy.example.evil', hosts, origins)).toBe(
      'origin',
    );
    expect(validateRequestHeaders('localhost', 'null', hosts, origins)).toBe('origin');
    expect(validateRequestHeaders('localhost', ['https://proxy.example'], hosts, origins)).toBe(
      'origin',
    );
  });

  it('rejects non-HTTP and credential-bearing origins', () => {
    expect(normalizeOrigin('file:///tmp/example')).toBeUndefined();
    expect(normalizeOrigin('https://user@proxy.example')).toBeUndefined();
    expect(normalizeOrigin('https://proxy.example/path')).toBeUndefined();
  });
});
