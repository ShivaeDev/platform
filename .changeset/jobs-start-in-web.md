---
"@shivaedev/create-app": patch
"@shivaedev/deploy": patch
"@shivaedev/email": patch
"@shivaedev/server": patch
"@shivaedev/skills": patch
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/create-app`: A new app runs its jobs in the web server, so it pays for one service on Railway in place of two. An app that already has a worker and wants to keep it takes back the changes of `create-app update` in `src/server/app.ts`, `.railway/project.ts` and `src/test-support/startHost.ts`.
- `@shivaedev/create-app`: The stories of a new app start it with `startHost` from `src/test-support/startHost.ts`, and `host.jobs` runs its jobs. `create-app resource` writes that import, so rename `src/test-support/host.ts` in an older app.
- `@shivaedev/deploy`: The new guide `docs/worker.md` says when an app needs a worker of its own, and how to move the jobs there.
- `@shivaedev/email`: Without a mail account, the message names the service that runs the jobs and no longer a worker.
- `@shivaedev/server`: The guides start with jobs in the web server.
- `@shivaedev/skills`: The steps for a broken app no longer expect a worker.
- `@shivaedev/test-kits`: The guides run the jobs of a story with `host.jobs`.
