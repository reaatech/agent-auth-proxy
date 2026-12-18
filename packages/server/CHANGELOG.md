# @reaatech/agent-auth-proxy-server

## 3.0.0

### Major Changes

- [#53](https://github.com/reaatech/agent-auth-proxy/pull/53) [`385c06e`](https://github.com/reaatech/agent-auth-proxy/commit/385c06e062b0887a224e39122fb648373bbe13ca) Thanks [@reaatech](https://github.com/reaatech)! - Require explicit scopes and active user-agent grants for every proxy request, write-category grants for mutations, and OAuth callback identity binding to the initiating user.
  
  Bind to loopback by default, require explicit remote opt-in and Host allowlists, deny unlisted browser Origins, protect metrics with the admin key, remove Compose credential fallbacks, and add upstream deadlines and response limits.
  
  Modernize dependencies, supported Node versions, CI security checks, and release verification.

### Patch Changes

- Updated dependencies [[`385c06e`](https://github.com/reaatech/agent-auth-proxy/commit/385c06e062b0887a224e39122fb648373bbe13ca)]:
  - @reaatech/agent-auth-proxy-core@2.0.1

## 2.0.0

### Major Changes

- [#9](https://github.com/reaatech/agent-auth-proxy/pull/9) [`53ad1e3`](https://github.com/reaatech/agent-auth-proxy/commit/53ad1e30373c4f2f42662c15962d2c28bf01756c) Thanks [@reaatech](https://github.com/reaatech)! - Initial public release. Splits the agent-auth-proxy into three publishable packages:

  - `@reaatech/agent-auth-proxy-core` — shared zod schemas, OAuth/scope types, and error classes.
  - `@reaatech/agent-auth-proxy-client` — typed `AgentClient` and `AdminClient` SDKs (fetch-based, framework-free) for talking to the proxy server.
  - `@reaatech/agent-auth-proxy-server` — Fastify-based proxy server, embeddable via `buildApp()`/`start()` or runnable via the `agent-auth-proxy-server` bin.

### Patch Changes

- [`f905f24`](https://github.com/reaatech/agent-auth-proxy/commit/f905f24b951f0fe946c4acc4643eb471acb6eecb) Thanks [@reaatech](https://github.com/reaatech)! - - **@reaatech/agent-auth-proxy-core** (minor): Gains a new public API surface: the error class types (AppError, AuthError, ScopeError, UpstreamError, ValidationError) are now exported from core and re-exported by the sibling packages, giving downstream consumers a first-class, documented way to catch and handle proxy errors without depending on internal paths.

  - **@reaatech/agent-auth-proxy-server** (patch): Ships the previously-missing package README on the npm registry page, which materially improves discoverability and onboarding for downstream consumers and closes issue [#14](https://github.com/reaatech/agent-auth-proxy/issues/14); the package itself was effectively un-presented on npm without it.

- [#15](https://github.com/reaatech/agent-auth-proxy/pull/15) [`379840c`](https://github.com/reaatech/agent-auth-proxy/commit/379840c27df44a733f1ff98c5578232f213d8176) Thanks [@reaatech](https://github.com/reaatech)! - Fix: Missing README for @reaatech/agent-auth-proxy-server package

  Closes [#14](https://github.com/reaatech/agent-auth-proxy/issues/14)

- Updated dependencies [[`53ad1e3`](https://github.com/reaatech/agent-auth-proxy/commit/53ad1e30373c4f2f42662c15962d2c28bf01756c), [`f905f24`](https://github.com/reaatech/agent-auth-proxy/commit/f905f24b951f0fe946c4acc4643eb471acb6eecb)]:
  - @reaatech/agent-auth-proxy-core@2.0.0
