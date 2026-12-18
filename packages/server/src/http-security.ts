import { isIPv4, isIPv6 } from 'node:net';

function normalizeBindingHost(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');
}

export function isLoopbackHost(host: string): boolean {
  const normalized = normalizeBindingHost(host);
  if (normalized === 'localhost') return true;
  if (isIPv4(normalized)) return normalized.split('.')[0] === '127';
  return normalized === '::1';
}

export function isWildcardHost(host: string): boolean {
  return ['0.0.0.0', '::', '*'].includes(normalizeBindingHost(host));
}

function formatHostname(hostname: string): string {
  const normalized = normalizeBindingHost(hostname);
  return isIPv6(normalized) ? `[${normalized}]` : normalized;
}

export function normalizeHostname(value: string): string | undefined {
  if (
    value.length === 0 ||
    value.trim() !== value ||
    /[\s\\/@?#,]/.test(value) ||
    value.includes(']') !== value.includes('[')
  ) {
    return undefined;
  }

  try {
    const url = new URL(`http://${value}`);
    if (
      !url.hostname ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      return undefined;
    }
    return formatHostname(url.hostname);
  } catch {
    return undefined;
  }
}

export function normalizeOrigin(value: string): string | undefined {
  if (value.length === 0 || value.trim() !== value || /[\s\\@#,]/.test(value)) {
    return undefined;
  }

  try {
    const url = new URL(value);
    if (
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      !url.hostname ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      return undefined;
    }
    return `${url.protocol}//${formatHostname(url.hostname)}${url.port ? `:${url.port}` : ''}`;
  } catch {
    return undefined;
  }
}

export function resolveAllowedHosts(host: string, allowedHosts?: string[]): Set<string> {
  const configured = allowedHosts?.length
    ? allowedHosts
    : isLoopbackHost(host)
      ? ['localhost', '127.0.0.1', '[::1]']
      : [host];
  const normalized = new Set<string>();
  for (const value of configured) {
    const hostname = normalizeHostname(value);
    if (!hostname) throw new Error(`Invalid allowed host: ${value}`);
    normalized.add(hostname);
  }
  return normalized;
}

export function resolveAllowedOrigins(origins?: string[]): Set<string> {
  const normalized = new Set<string>();
  for (const value of origins ?? []) {
    const origin = normalizeOrigin(value);
    if (!origin) throw new Error(`Invalid allowed origin: ${value}`);
    normalized.add(origin);
  }
  return normalized;
}

export function validateRequestHeaders(
  hostHeader: string | string[] | undefined,
  originHeader: string | string[] | undefined,
  allowedHosts: Set<string>,
  allowedOrigins: Set<string>,
): 'host' | 'origin' | null {
  if (typeof hostHeader !== 'string') return 'host';
  const host = normalizeHostname(hostHeader);
  if (!host || !allowedHosts.has(host)) return 'host';

  if (originHeader === undefined) return null;
  if (typeof originHeader !== 'string') return 'origin';
  const origin = normalizeOrigin(originHeader);
  return origin && allowedOrigins.has(origin) ? null : 'origin';
}
