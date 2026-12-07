---
"@shivaedev/github": minor
---

### Added

- `@shivaedev/github`: `GitHubApp.installation(id, { scope })` and `withInstallation(id, effect, { scope })` return an installation client whose token is narrowed to the `permissions`, `repositories` or `repositoryIds` of the `InstallationScope`. Clients are cached per installation and scope, keep that scope when their token is exchanged again after expiry, and share the existing 100-client limit and 30-minute idle lifetime. Without a scope the client keeps the installation's full access, as before.
