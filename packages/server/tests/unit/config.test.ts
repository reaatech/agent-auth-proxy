import { describe, expect, it, vi } from 'vitest';

describe('Config validation', () => {
  it('should load test config with defaults', async () => {
    const { config } = await import('@/config');
    expect(config.nodeEnv).toBe('test');
    expect(config.port).toBe(3000);
    expect(config.host).toBe('127.0.0.1');
    expect(config.allowRemoteAccess).toBe(false);
    expect(config.masterKey).toBeDefined();
    expect(config.agentJwtSecret).toBeDefined();
    expect(config.databaseUrl).toBeDefined();
  });

  it('should use DATABASE_URL when set', async () => {
    const originalDbUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://custom:custom@localhost:5432/custom';

    vi.resetModules();
    const { config } = await import('@/config');
    expect(config.databaseUrl).toBe('postgresql://custom:custom@localhost:5432/custom');

    if (originalDbUrl !== undefined) {
      process.env.DATABASE_URL = originalDbUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
    vi.resetModules();
  });

  it('should reject remote binding without explicit opt-in', async () => {
    const originalHost = process.env.HOST;
    const originalRemote = process.env.ALLOW_REMOTE_ACCESS;
    process.env.HOST = '0.0.0.0';
    delete process.env.ALLOW_REMOTE_ACCESS;

    vi.resetModules();
    await expect(import('@/config')).rejects.toThrow(/remote access/i);

    if (originalHost === undefined) delete process.env.HOST;
    else process.env.HOST = originalHost;
    if (originalRemote === undefined) delete process.env.ALLOW_REMOTE_ACCESS;
    else process.env.ALLOW_REMOTE_ACCESS = originalRemote;
    vi.resetModules();
  });

  it('should require an explicit Host allowlist for wildcard remote binding', async () => {
    const originalHost = process.env.HOST;
    const originalRemote = process.env.ALLOW_REMOTE_ACCESS;
    const originalAllowedHosts = process.env.ALLOWED_HOSTS;
    process.env.HOST = '0.0.0.0';
    process.env.ALLOW_REMOTE_ACCESS = 'true';
    delete process.env.ALLOWED_HOSTS;

    vi.resetModules();
    await expect(import('@/config')).rejects.toThrow(/allowed hosts/i);

    if (originalHost === undefined) delete process.env.HOST;
    else process.env.HOST = originalHost;
    if (originalRemote === undefined) delete process.env.ALLOW_REMOTE_ACCESS;
    else process.env.ALLOW_REMOTE_ACCESS = originalRemote;
    if (originalAllowedHosts === undefined) delete process.env.ALLOWED_HOSTS;
    else process.env.ALLOWED_HOSTS = originalAllowedHosts;
    vi.resetModules();
  });

  it('should trim list entries and ignore blank values', async () => {
    const originalAllowedHosts = process.env.ALLOWED_HOSTS;
    const originalAllowedOrigins = process.env.ALLOWED_ORIGINS;
    process.env.ALLOWED_HOSTS = ' localhost, ,127.0.0.1, ';
    process.env.ALLOWED_ORIGINS = 'https://app.example.com,, ';

    vi.resetModules();
    const { config } = await import('@/config');
    expect(config.allowedHosts).toEqual(['localhost', '127.0.0.1']);
    expect(config.allowedOrigins).toEqual(['https://app.example.com']);

    if (originalAllowedHosts === undefined) delete process.env.ALLOWED_HOSTS;
    else process.env.ALLOWED_HOSTS = originalAllowedHosts;
    if (originalAllowedOrigins === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = originalAllowedOrigins;
    vi.resetModules();
  });

  it('should require masterKey without fallback in non-test env', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalMasterKey = process.env.MASTER_KEY;
    const originalDbUrl = process.env.DATABASE_URL;
    process.env.NODE_ENV = 'production';
    delete process.env.MASTER_KEY;
    process.env.DATABASE_URL = 'postgresql://prod:prod@localhost:5432/prod';

    vi.resetModules();
    await expect(import('@/config')).rejects.toThrow();

    process.env.NODE_ENV = originalNodeEnv;
    if (originalMasterKey !== undefined) {
      process.env.MASTER_KEY = originalMasterKey;
    }
    if (originalDbUrl !== undefined) {
      process.env.DATABASE_URL = originalDbUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
    vi.resetModules();
  });
});
