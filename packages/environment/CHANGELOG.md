# Changelog

## 0.1.0 - 2026-12-08

### Added

- a new package that answers whether a process is a deployment in one place. `runtimeMode` and `isDeployment` from `@shivaedev/environment/deployment.ts` are Effect `Config` values that count only `NODE_ENV=development` or `test` as development; any other value, unset included, is a deployment. They read `NODE_ENV` from the process environment, which `ProcessConfigProvider` holds, never from the current `ConfigProvider`; a story provides that reference to simulate a deployment or a process without `NODE_ENV`.
