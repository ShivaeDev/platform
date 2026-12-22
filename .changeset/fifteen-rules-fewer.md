---
"@shivaedev/quality": minor
---

### Breaking

- Fifteen rules are gone. Run `quality baseline prune` to drop their baseline entries, and delete their names from `exceptions` and `rules` in `quality.config.ts`: an exception that names one fails as a stale entry, and a `rules` setting that names one stops the run.
  - Nothing replaces `tests/no-limit-imports`, `effect/inline-platform-provide` and `tests/positive-refusals`, which found nothing.
  - TypeScript reports what `imports/resolvable` reported. `suppressions/no-ignore-deprecations` goes because TypeScript 7 ignores the option.
  - The Biome preset reports what `react/nested-components`, `effect/process-starts`, `effect/rpc-boundary`, `tests/no-expect-in-support`, `effect/rpc-handlers`, `effect/tool-handlers`, `effect/host-cors`, `boundaries/node-env`, `boundaries/public-url` and `tests/database-url` reported. Record debt you keep with `quality baseline write` under the new names: `--rule biome/lint/correctness/noComponentHookFactories`, `--rule biome/lint/style/noRestrictedImports` for the two import rules and `--rule biome/plugin` for the last seven. A permanent exception to an import rule names `biome/lint/style/noRestrictedImports`; the plugin takes none.
- The Biome preset also reports a type-only import of `ChildProcess` or `node:child_process`, and a component or hook that a factory returns directly. It no longer sees a renamed import, a constant that holds a variable's name, or a kit that serves its handlers through the native `toLayer`.
- `suppressions/biome-overrides` reports a `noRestrictedImports` setting in an application's own Biome config, also at level `error`, because its list replaces the preset's. Declare the import border as a fence instead.

### Changed

- `suppressions/no-double-cast` names the honest repair: `Predicate.hasProperty`, or the field in its Schema. `comments/max-per-file` asks for the comment that explains least to go, instead of joining two.
