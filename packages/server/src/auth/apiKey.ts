import { createHash, randomBytes } from 'node:crypto';

export function generateApiKey(): string {
  return `aap_${randomBytes(32).toString('base64url')}`;
}

export function hashApiKey(apiKey: string): string {
  // codeql[js/insufficient-password-hash] SHA-256 indexes 256-bit random bearer API keys, not passwords.
  return createHash('sha256').update(apiKey).digest('hex');
}
