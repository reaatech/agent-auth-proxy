import { z } from 'zod';
import { isLoopbackHost, isWildcardHost } from '@/http-security';

const configSchema = z
  .object({
    nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
    port: z.coerce.number().default(3000),
    host: z.string().min(1).default('127.0.0.1'),
    allowRemoteAccess: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    allowedHosts: z.array(z.string().min(1)).optional(),
    allowedOrigins: z.array(z.string().min(1)).optional(),
    databaseUrl: z.string(),
    masterKey: z
      .base64()
      .length(44)
      .refine((value) => Buffer.from(value, 'base64').byteLength === 32, {
        message: 'MASTER_KEY must decode to exactly 32 bytes',
      }),
    agentJwtSecret: z.string().min(32),
    agentJwtExpiry: z.coerce.number().default(3600),
    adminApiKey: z.string().min(32),
    oauthRedirectUri: z.string().url().optional(),
    googleClientId: z.string().optional(),
    googleClientSecret: z.string().optional(),
    githubClientId: z.string().optional(),
    githubClientSecret: z.string().optional(),
    auditRetentionDays: z.coerce.number().default(90),
    siemEndpoint: z.string().url().optional(),
    siemApiKey: z.string().optional(),
    rateLimitGlobalMax: z.coerce.number().default(1000),
    upstreamRequestTimeoutMs: z.coerce.number().int().positive().default(30000),
    proxyStreamTimeoutMs: z.coerce.number().int().positive().default(60000),
    proxyResponseLimitBytes: z.coerce
      .number()
      .int()
      .positive()
      .default(50 * 1024 * 1024),
    auditBatchSize: z.coerce.number().default(100),
    auditFlushIntervalMs: z.coerce.number().default(5000),
    proxyBodyLimitBytes: z.coerce.number().default(10 * 1024 * 1024),
    proxyStreamThresholdBytes: z.coerce.number().default(1 * 1024 * 1024),
  })
  .superRefine((value, context) => {
    if (!isLoopbackHost(value.host) && !value.allowRemoteAccess) {
      context.addIssue({
        code: 'custom',
        path: ['allowRemoteAccess'],
        message: 'Remote access requires ALLOW_REMOTE_ACCESS=true',
      });
    }
    if (
      isWildcardHost(value.host) &&
      value.allowRemoteAccess &&
      (!value.allowedHosts || value.allowedHosts.length === 0)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['allowedHosts'],
        message: 'Wildcard remote binding requires an explicit allowed hosts list',
      });
    }
  });

export type Config = z.infer<typeof configSchema>;

function parseList(value: string | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const isTest = process.env.NODE_ENV === 'test';

export const config: Config = configSchema.parse({
  nodeEnv: process.env.NODE_ENV,
  port: process.env.PORT,
  host: process.env.HOST,
  allowRemoteAccess: process.env.ALLOW_REMOTE_ACCESS,
  allowedHosts: parseList(process.env.ALLOWED_HOSTS),
  allowedOrigins: parseList(process.env.ALLOWED_ORIGINS),
  databaseUrl:
    process.env.DATABASE_URL ?? (isTest ? 'postgresql://test:test@localhost:5432/test' : undefined),
  masterKey: process.env.MASTER_KEY,
  agentJwtSecret: process.env.AGENT_JWT_SECRET,
  agentJwtExpiry: process.env.AGENT_JWT_EXPIRY,
  adminApiKey: process.env.ADMIN_API_KEY,
  oauthRedirectUri:
    process.env.OAUTH_REDIRECT_URI ?? (isTest ? 'http://localhost:3000' : undefined),
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  githubClientId: process.env.GITHUB_CLIENT_ID,
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET,
  auditRetentionDays: process.env.AUDIT_RETENTION_DAYS,
  siemEndpoint: process.env.SIEM_ENDPOINT,
  siemApiKey: process.env.SIEM_API_KEY,
  rateLimitGlobalMax: process.env.RATE_LIMIT_GLOBAL_MAX,
  upstreamRequestTimeoutMs: process.env.UPSTREAM_REQUEST_TIMEOUT_MS,
  proxyStreamTimeoutMs: process.env.PROXY_STREAM_TIMEOUT_MS,
  proxyResponseLimitBytes: process.env.PROXY_RESPONSE_LIMIT_BYTES,
  auditBatchSize: process.env.AUDIT_BATCH_SIZE,
  auditFlushIntervalMs: process.env.AUDIT_FLUSH_INTERVAL_MS,
  proxyBodyLimitBytes: process.env.PROXY_BODY_LIMIT_BYTES,
  proxyStreamThresholdBytes: process.env.PROXY_STREAM_THRESHOLD_BYTES,
});
