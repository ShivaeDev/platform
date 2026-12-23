---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `startedHost(webHost(app, web))` from `host/started.ts` starts the app in a story on the story's database, a free port and a test secret for the sign-in. It returns `visitor()`, `baseUrl`, `origin`, `jobs`, `logs` and `context`. `env` adds or removes settings, and `behindProxy: true` puts the app behind a proxy at `https://app.example`.
