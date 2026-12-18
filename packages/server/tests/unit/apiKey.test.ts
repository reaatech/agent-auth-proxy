import { describe, expect, it } from 'vitest';
import { generateApiKey, hashApiKey } from '@/auth/apiKey';

describe('API keys', () => {
  it('generates distinct keys with 256 bits of randomness', () => {
    const first = generateApiKey();
    const second = generateApiKey();

    expect(first).toMatch(/^aap_[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(first.slice(4), 'base64url')).toHaveLength(32);
    expect(second).not.toBe(first);
  });

  it('preserves the existing SHA-256 digest format', () => {
    expect(hashApiKey('aap_revokedagent123456')).toBe(
      '6dfa3ad556716c28ae0b21bc9ca370ba10381c2656978c578a4d5f74db539fb8',
    );
    expect(hashApiKey('aap_revokedagent123457')).not.toBe(hashApiKey('aap_revokedagent123456'));
  });
});
