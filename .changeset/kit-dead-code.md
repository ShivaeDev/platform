---
"@shivaedev/quality": minor
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/quality`: `code/unused` no longer treats every file in `src/test-support/` as an entry point, so a kit file, verb or export that no test, config or declared entry reaches is reported like other dead code. To migrate, delete the dead kit code. Declare a kit script that is only spawned by path in `quality.config.ts` `entries`, or record existing debt with `quality baseline write --rule code/unused`.

### Changed

- `@shivaedev/create-app`: The starter declares its spawned deployment script `src/test-support/deployApplication.ts` in `quality.config.ts` `entries`, and drops its unused `allowed` answer helper. It also declares the foundation kits that feature-module stories build on (`accountDeletion.ts`, `answers.ts`, `deploymentProcesses.ts` and `stylesheets.ts` in `src/test-support/`), because a `--minimal` app has no feature module to reach them.
