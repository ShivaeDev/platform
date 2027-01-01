# Changelog

## 0.6.0 - 2027-01-01

### Added

- `loopbackAddress(address)` from `loopbackAddress.ts` says whether an IP address is this machine's own.

## 0.5.0 - 2027-01-01

### Added

- `developmentOrigin` is where the dev server listens.

## 0.4.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.4.0 - 2026-12-23

### Added

- `localSettings` reads `.env.local` and never replaces a variable that is set.

## 0.3.0 - 2026-12-23

### Added

- `networkOrigin` says whether `PUBLIC_URL` is such an address.

## 0.2.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.2.0 - 2026-12-08

### Added

- `publicOrigin` from `publicOrigin.ts` is the one reading of `PUBLIC_URL`. It yields `{ origin, configured }`, requires `PUBLIC_URL` in a deployment with a configuration error naming it, and defaults to `http://127.0.0.1:5173` with `configured: false` in a development or test process.

## 0.1.0 - 2026-12-08

### Added

- a new package that answers whether a process is a deployment in one place. `runtimeMode` and `isDeployment` from `@shivaedev/environment/deployment.ts` are Effect `Config` values that count only `NODE_ENV=development` or `test` as development; any other value, unset included, is a deployment. They read `NODE_ENV` from the process environment, which `ProcessConfigProvider` holds, never from the current `ConfigProvider`; a story provides that reference to simulate a deployment or a process without `NODE_ENV`.
