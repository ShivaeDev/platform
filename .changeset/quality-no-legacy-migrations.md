---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `quality exceptions migrate` is gone, and a config with a `registry` key fails as invalid. Exceptions live only in `quality.config.ts`'s `exceptions`. A repository that still has a legacy registry runs `quality exceptions migrate` with `@shivaedev/quality` 0.90 first, then removes `registry` from its config.
- `@shivaedev/quality`: `quality baseline migrate` and its `--from` option are gone, and lint no longer looks for `quality/baseline.json` or `quality/baseline.jsonl`. A repository with a baseline in either earlier form runs `quality baseline migrate` with `@shivaedev/quality` 0.90 first.
- `@shivaedev/quality`: the modules behind those migrations are gone from the package exports: `exceptions/migrateConfig.ts`, `exceptions/migrateBiome.ts`, `exceptions/MigrationFailure.ts`, `baseline/legacy.ts`, `cli/migrateBaseline.ts` and `cli/migrateExceptions.ts`, and `ResolvedConfig` from `config/load.ts` has no `registry` field. `ResolvedConfig` also drops `biomeDeclarations`, which carried the `suppressions/biome-overrides` declarations below. Code that imported them runs its migration with `@shivaedev/quality` 0.90 and drops the imports.
- `@shivaedev/quality`: `suppressions/biome-overrides` takes no options, so a config that sets its `declared` option fails as invalid with "this rule takes no options". Move each declared weakening into `quality.config.ts`: delete it from the Biome config and add an exception `{ files, reason, rules: ["biome/<rule>"] }`, such as `rules: ["biome/lint/correctness/noEmptyPattern"]`, to `exceptions`.
- `@shivaedev/quality`: `ReportContext` from `report/render.ts` names the exceptions label `exceptions` instead of `registry`. Code that builds a report context renames the field.
