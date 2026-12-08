---
"@shivaedev/environment": minor
"@shivaedev/identity": minor
"@shivaedev/email": minor
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/environment`: `publicOrigin` from `publicOrigin.ts` is the one reading of `PUBLIC_URL`. It yields `{ origin, configured }`, requires `PUBLIC_URL` in a deployment with a configuration error naming it, and defaults to `http://127.0.0.1:5173` with `configured: false` in a development or test process.
- `@shivaedev/quality`: `boundaries/public-url` reports any other module that reads `PUBLIC_URL` through `Config` or `process.env`.

### Breaking

- `@shivaedev/identity`: `betterAuthMount`, and `provisionAdmin` with it, read the public origin through `publicOrigin`, so a deployment without `PUBLIC_URL` now fails at startup with a configuration error naming it instead of trusting loopback origins. Set `PUBLIC_URL` to the app's public URL wherever the host or `pnpm admin:create` runs as a deployment. Development and test processes without it keep the loopback defaults.

### Changed

- `@shivaedev/email`: `authEmailQueue`'s `emails` reads `publicOrigin` instead of its own `PUBLIC_URL` reading, with the same deployment refusal and development default.
