import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: {
      USE_PGLITE: process.env.USE_PGLITE ?? 'true',
      MASTER_KEY: 'YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE=',
      AGENT_JWT_SECRET: 'test-agent-jwt-secret-32-bytes-long!!',
      ADMIN_API_KEY: 'test-admin-api-key-secret-32-bytes-long!!',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 84,
        functions: 83,
        branches: 74,
        statements: 83,
      },
      exclude: [
        'node_modules/',
        'dist/',
        'tests/',
        '**/*.d.ts',
        'src/types/**',
        'scripts/**',
        '*.config.*',
        '.eslintrc.cjs',
        'test-*.ts',
        'test-*.mjs',
        'src/db/schema/**',
      ],
    },
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 30000,
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      '@': '/src',
      '@auth': '/src/auth',
      '@config': '/src/config',
      '@db': '/src/db',
      '@services': '/src/services',
      '@types': '/src/types',
      '@utils': '/src/utils',
      '@proxy': '/src/proxy',
    },
  },
});
