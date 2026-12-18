---
'@reaatech/agent-auth-proxy-server': major
'@reaatech/agent-auth-proxy-core': patch
'@reaatech/agent-auth-proxy-client': patch
---

Require explicit scopes and active user-agent grants for every proxy request, write-category grants for mutations, and OAuth callback identity binding to the initiating user.

Bind to loopback by default, require explicit remote opt-in and Host allowlists, deny unlisted browser Origins, protect metrics with the admin key, remove Compose credential fallbacks, and add upstream deadlines and response limits.

Modernize dependencies, supported Node versions, CI security checks, and release verification.
