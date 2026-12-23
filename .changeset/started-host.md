---
"@shivaedev/create-app": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `startedHost(webHost(app, web))` from `host/started.ts` starts the app in a story on the story's database, a free port and a test secret for the sign-in. It returns `visitor()`, `baseUrl`, `origin`, `jobs`, `logs` and `context`; what a story runs with `context` is in `logs` too. With `auth: AppAuth`, `host.signedIn("alice", { role })` is a visitor who has an account and is signed in. `env` adds or removes settings, and `behindProxy: true` puts the app behind a proxy at `https://app.example`.
- `@shivaedev/test-kits`: `mintUser` takes `password` and `emailVerified: false`.

### Changed

- `@shivaedev/create-app`: the story kit that `create-app resource` writes takes its people from `host.signedIn(name)` and `host.visitor()`. An older app adds `signedIn` to its `src/test-support/host.ts` by starting the host with `startedHost`.
