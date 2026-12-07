---
"@shivaedev/environment": minor
"@shivaedev/email": minor
"@shivaedev/server": minor
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/environment`: a new package that answers whether a process is a deployment in one place. `runtimeMode`, `isDevelopment` and `isDeployment` from `@shivaedev/environment/deployment.ts` are Effect `Config` values that count only `NODE_ENV=development` or `test` as development; any other value, unset included, is a deployment.
- `@shivaedev/quality`: the `boundaries/node-env` rule reports reads of `NODE_ENV` outside `options.owners`, so code asks `@shivaedev/environment` instead of reading the variable again.

### Breaking

- `@shivaedev/email`: an unset `NODE_ENV`, `staging` and every value other than `development` or `test` now count as a deployment. Previously only `production` did. In a deployment `mailerLayer()` sends through Resend and requires `EMAIL_FROM` and `RESEND_API_KEY` instead of printing messages with their live links to stdout, the log mailer writes only the redacted log record, and `authEmailQueue` requires `PUBLIC_URL` instead of defaulting to `http://127.0.0.1:5173`. `pnpm dev` from `@shivaedev/server` already sets `NODE_ENV=development` and Vitest sets `test`. Migrate local runs and test kits that relied on an unset `NODE_ENV` meaning development by setting `NODE_ENV=development` for local processes, or `"NODE_ENV": "test"` in the env records that test kits pass to `ConfigProvider` or spawned processes.
- `@shivaedev/server`: the host follows the same rule. `makePlatformRuntime` honors `developmentCacheKey` only under `NODE_ENV=development` or `test`, so an unset `NODE_ENV` or `staging` no longer shares cached runtimes; local trace storage stays limited to `NODE_ENV=development`. Set `NODE_ENV` explicitly where a process relied on an unset value to cache its runtime.
