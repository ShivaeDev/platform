---
"@shivaedev/quality": minor
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/quality`: `testProjects` takes no options and starts five workers. For another number write `{ ...testProjects(), maxWorkers: 3 }`; for coverage in every run set Vitest's own `coverage` the same way. `connectionBudget: 80, connectionsPerWorker: 14` was the default, so it can go. The type `TestProjectsOptions` is gone.
- `@shivaedev/build`: `appTestConfig` takes only the export conditions. For another number of workers use Vitest's `mergeConfig(appTestConfig(), { test: { maxWorkers: 3 } })`.
- `@shivaedev/quality`: `quality fix` has no `--rule` any more. It writes the replacements that `files/ascii` names in every run.
- `@shivaedev/quality`: The project's `generate` script runs with pnpm, whatever `packageManager` says, as `quality ci` runs the others.
