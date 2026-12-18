# Contributing to agent-auth-proxy

Thank you for your interest in contributing to agent-auth-proxy! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [How to Contribute](#how-to-contribute)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Security](#security)
- [License](#license)

## Code of Conduct

### Our Pledge

We as members, contributors, and leaders pledge to make participation in our
community a harassment-free experience for everyone, regardless of age, body
size, visible or invisible disability, ethnicity, sex characteristics, gender
identity and expression, level of experience, education, socio-economic status,
nationality, personal appearance, race, religion, or sexual identity
and orientation.

### Our Standards

Examples of behavior that contributes to a positive environment:

* Demonstrating empathy and kindness toward other people
* Being respectful of differing opinions, viewpoints, and experiences
* Giving and gracefully accepting constructive feedback
* Accepting responsibility and apologizing to those affected by our mistakes
* Focusing on what is best for the overall community

Examples of unacceptable behavior:

* The use of sexualized language or imagery, and sexual attention or advances
* Trolling, insulting or derogatory comments, and personal or political attacks
* Public or private harassment
* Publishing others' private information without explicit permission
* Other conduct which could reasonably be considered inappropriate

## Getting Started

### Prerequisites

- Node.js 22.18+ (CI covers Node 22, 24, and 26)
- pnpm 12.29+
- PostgreSQL 15+ (for development)
- Docker and Docker Compose (optional, for containerized development)
- Git

### Repository Structure

This is a pnpm + Turborepo monorepo with three publishable packages.

```
agent-auth-proxy/
├── packages/
│   ├── core/                  # @reaatech/agent-auth-proxy-core (zod, types, errors)
│   ├── client/                # @reaatech/agent-auth-proxy-client (typed SDK)
│   └── server/                # @reaatech/agent-auth-proxy-server (Fastify app)
│       ├── src/
│       │   ├── api/           # Routes and middleware
│       │   ├── auth/          # OAuth2 manager, key vault, scope enforcer
│       │   ├── config/        # Environment + app configuration
│       │   ├── db/            # Drizzle schema and migrations
│       │   ├── proxy/         # Proxy engine
│       │   ├── services/      # Audit logging, cleanup tasks
│       │   ├── utils/         # Crypto, logger
│       │   ├── app.ts         # buildApp() / start() — library entry
│       │   └── bin.ts         # CLI entry
│       ├── tests/
│       └── scripts/           # migrate.ts, seed.ts
├── docs/                      # Documentation
├── skills/                    # Agent skill definitions
├── .github/                   # GitHub workflows
├── .changeset/                # Changesets for versioning
├── docker/                    # Docker assets
├── k8s/                       # Kubernetes manifests
├── Dockerfile                 # Builds + runs packages/server
├── pnpm-workspace.yaml
├── turbo.json
├── biome.json
└── package.json               # Workspace root (private)
```

## Development Setup

### 1. Fork and Clone

```bash
# Fork the repository on GitHub (github.com/reaatech/agent-auth-proxy)

# Clone your fork
git clone https://github.com/<your-username>/agent-auth-proxy.git
cd agent-auth-proxy

# Add upstream remote
git remote add upstream https://github.com/reaatech/agent-auth-proxy.git
```

### 2. Install Dependencies

```bash
# Enable the repository-pinned pnpm version
corepack enable

# Install dependencies
pnpm install
```

### 3. Set Up Environment

```bash
# Copy environment example
cp .env.example .env

# Edit .env with your configuration
# Required: Database URL, OAuth provider credentials
```

### 4. Set Up Database

```bash
# Using Docker (recommended)
docker compose up -d db

# Or connect to your local PostgreSQL
# Update DATABASE_URL in .env

# Run migrations
pnpm db:migrate

# (Optional) Seed database with test data
pnpm db:seed
```

### 5. Start Development Server

```bash
# Start development server with hot reload
pnpm run dev

# Server will be available at http://localhost:3000
```

## How to Contribute

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

* A clear, descriptive title
* Steps to reproduce the behavior
* Expected vs actual behavior
* Environment details (Node version, OS, database version)
* Any relevant logs or error messages

**Example:**
```markdown
**Title:** Token refresh fails with PostgreSQL 15

**Steps to Reproduce:**
1. Configure OAuth2 with Google
2. Complete authorization flow
3. Wait for token to expire
4. Attempt API call through proxy

**Expected:** Token should refresh automatically
**Actual:** 500 error with "connection timeout"

**Environment:**
- Node.js 22.18.0
- PostgreSQL 15.4
- macOS Ventura 13.5
```

### Suggesting Features

Feature suggestions are welcome! Please provide:

* Use case and motivation
* Proposed solution
* Alternatives considered
* Additional context

### Your First Code Contribution

Unsure where to start? Look for issues labeled:
- `good first issue` - Good for newcomers
- `help wanted` - Needs contribution
- `enhancement` - New features

## Coding Standards

### TypeScript

* Use strict mode (`strict: true` in tsconfig.json)
* Define explicit return types for functions
* Use interfaces for object shapes
* Prefer `const` over `let` where possible
* Use meaningful variable names

### Code Style

We use [Biome](https://biomejs.dev) for both linting and formatting (one tool, no Prettier):

```bash
# Check lint + format
pnpm run lint

# Fix auto-fixable issues
pnpm run lint:fix

# Format code
pnpm run format

# Check formatting only
pnpm run format:check
```

Biome runs across the whole workspace from the root — there are no per-package lint configs.

### Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add OAuth2 token caching
fix: resolve race condition in token refresh
docs: update API documentation
refactor: improve error handling in proxy engine
test: add integration tests for scope enforcement
chore: update dependencies
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Security Considerations

When writing code:

* Never log sensitive data (tokens, keys, passwords)
* Always validate and sanitize user input
* Use parameterized queries for database operations
* Implement proper error handling without leaking information
* Follow the principle of least privilege

## Testing

### Running Tests

```bash
# Run all tests
pnpm run test

# Run tests in watch mode
pnpm run test:watch

# Run with coverage
pnpm run test:coverage

# Run security tests
pnpm run test:security
```

### Writing Tests

* Write tests for all new features and bug fixes
* Aim for >80% code coverage
* Include unit, integration, and security tests
* Use descriptive test names

**Example Test Structure** (server package — `packages/server/tests/...`):

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { OAuth2Manager } from '@/auth/managers/oauth2Manager';

describe('OAuth2Manager', () => {
  let oauth2Manager: OAuth2Manager;

  beforeEach(() => {
    oauth2Manager = new OAuth2Manager(testConfig);
  });

  describe('generatePKCE', () => {
    it('should generate valid PKCE parameters', () => {
      const { codeVerifier, codeChallenge, state } = oauth2Manager.generatePKCE();

      expect(codeVerifier).toHaveLength(43);
      expect(codeChallenge).toHaveLength(43);
      expect(state).toHaveLength(22);
    });
  });
});
```

The `@/*` path alias resolves to `packages/server/src/*` from inside the server package. Cross-package imports use the package name, e.g. `import { AuthError } from '@reaatech/agent-auth-proxy-core'`.

## Pull Request Process

### Before Submitting

1. **Update Documentation**
   - Update README.md if user-facing changes
   - Add inline comments for complex logic
   - Update API documentation if endpoints change

2. **Add Tests**
   - Write tests for new functionality
   - Ensure all tests pass
   - Maintain or improve code coverage

3. **Check Code Quality**
   ```bash
   pnpm run lint
   pnpm run format
   pnpm run typecheck
   pnpm run test
   ```

4. **Add a Changeset**
   - Run `pnpm changeset` and follow the prompts.
   - Pick the affected package(s): `@reaatech/agent-auth-proxy-core`, `-client`, `-server`.
   - Choose a bump level (patch / minor / major) and write a one-line summary — this becomes the changelog entry on release.
   - Commit the generated `.changeset/*.md` file with your PR.

### Submitting PR

1. **Create Branch**
   ```bash
   git checkout -b feat/your-feature-name
   # or
   git checkout -b fix/issue-description
   ```

2. **Make Changes**
   - Follow coding standards
   - Write tests
   - Commit frequently with clear messages

3. **Push and Create PR**
   ```bash
   git push origin feat/your-feature-name
   ```

4. **Fill PR Template**
   - Describe changes
   - Link related issues
   - Add screenshots if UI changes
   - Checklist all completed items

### PR Review Process

1. **Automated Checks**
   - CI pipeline must pass
   - Code coverage requirements met
   - Security scans pass

2. **Code Review**
   - At least one maintainer approval required
   - Address all review comments
   - Request re-review after changes

3. **Merge**
   - Squash and merge for feature branches
   - Maintain clean commit history
   - Delete branch after merge

### Release Readiness

Before requesting a release, include a changeset and verify `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build`, and `pnpm audit --audit-level=low`. Inspect package contents with `pnpm pack --recursive` and test the packed artifacts without calling external providers.

After review and merge, a maintainer can run the manual **Release** workflow on GitHub-hosted runners. The workflow uses the repository-pinned pnpm 12.29.0 and authenticates to npm with GitHub OIDC trusted publishing, without an npm access token. It validates changesets, reruns tests and the audit, builds the packages, and runs the existing `pnpm release` script through Changesets. That script invokes `pnpm publish`; `PNPM_CONFIG_PROVENANCE=true` enables npm provenance attestations for each published package.

After Changesets reports newly published packages, the **Release** workflow calls **GitHub Packages** with exactly that package/version list. The mirror uses a job-scoped `packages: write` permission and an isolated `NPM_CONFIG_USERCONFIG` containing the job's `GITHUB_TOKEN` for `npm.pkg.github.com`; npm publication and its OIDC configuration remain in the release job. Workflow-only changes do not need a changeset or a new npm release.

To backfill or repair a GitHub Packages mirror, run **GitHub Packages** manually from the default branch:

```bash
gh workflow run github-packages.yml --repo reaatech/agent-auth-proxy
```

With no input, it selects the current version of every non-private workspace package. To select specific current or historical releases, supply a JSON array:

```bash
gh workflow run github-packages.yml --repo reaatech/agent-auth-proxy \
  -f packages_json='[{"name":"@reaatech/agent-auth-proxy-core","version":"2.0.1"}]'
```

For every selected release, the planner requires the exact version on npm and a matching remote Changesets tag whose tagged manifest is public and has the requested name/version. Each package job checks out and verifies that tag, runs lint, formatting, type checks, tests, the dependency audit, and the build, then publishes and verifies the GitHub Packages record. Versions already mirrored are skipped. Jobs use `fail-fast: false`, so after a partial failure, rerunning the workflow processes only versions that are still missing. Private packages are excluded from automatic selection and rejected in explicit selections.

Before the first tokenless release, an npm maintainer must configure and audit a trusted publisher for each package. Every mapping must use repository `reaatech/agent-auth-proxy`, workflow file `release.yml`, a blank environment, and direct-publish permission:

| Package | Repository | Workflow | Environment | Permission |
| --- | --- | --- | --- | --- |
| `@reaatech/agent-auth-proxy-core` | `reaatech/agent-auth-proxy` | `release.yml` | blank | direct publish |
| `@reaatech/agent-auth-proxy-client` | `reaatech/agent-auth-proxy` | `release.yml` | blank | direct publish |
| `@reaatech/agent-auth-proxy-server` | `reaatech/agent-auth-proxy` | `release.yml` | blank | direct publish |

Configure the three mappings with npm 11.15.0 or newer, leaving `--environment` unset to keep it blank:

```bash
npm trust github @reaatech/agent-auth-proxy-core --repo reaatech/agent-auth-proxy --file release.yml --allow-publish
npm trust github @reaatech/agent-auth-proxy-client --repo reaatech/agent-auth-proxy --file release.yml --allow-publish
npm trust github @reaatech/agent-auth-proxy-server --repo reaatech/agent-auth-proxy --file release.yml --allow-publish
```

Run `npm trust list <package>` for each package and confirm the repository, workflow, blank environment, and direct-publish permission before dispatching a release. Publication and any public security advisory remain separate maintainer decisions.

## Security

### Reporting Security Vulnerabilities

**DO NOT** create public issues for security vulnerabilities. Instead:

1. Email security@reaatech.dev
2. Include detailed description
3. Provide reproduction steps
4. Allow 48 hours for response

### Security Best Practices

When contributing:

* Never commit secrets or credentials
* Use environment variables for sensitive configuration
* Implement input validation and sanitization
* Follow OWASP guidelines
* Keep dependencies updated
* Use security scanning tools

## License

By contributing, you agree that your contributions will be licensed under the MIT License. See [LICENSE](LICENSE) for details.

## Getting Help

- **GitHub Issues**: For bugs and feature requests
- **GitHub Discussions**: For questions and general discussion
- **Discord**: Join our community server (link in README)
- **Email**: contributors@reaatech.dev

## Recognition

Contributors will be recognized in:

- README.md contributors section
- GitHub Contributors graph
- Release notes for significant contributions
- Annual contributor appreciation

Thank you for contributing to agent-auth-proxy! 🎉
