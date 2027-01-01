# @shivaedev/github

This package is the shared GitHub client for Platform tools and applications. Applications describe the data they need with Schema and decide what to do with it; this package owns authentication, conditional representations, pagination, bounded bodies, GitHub's resource budgets and the GitHub-specific edges: webhook signatures, sticky comments and artifact downloads.

It builds on the outbound HTTP pieces of `@shivaedev/http`, never on a second HTTP stack. GitHub status translation happens at one edge, so callers match typed tags instead of parsing GitHub messages, and credentials never reach failures, logs or spans. A list fetches only as its consumer pulls.

When goals conflict, correct observations and typed failures win first, then quota efficiency, then convenience. A rate limit tells a caller when to defer; scheduling, retries beyond the single installation-token refresh and application policy belong to that caller.
