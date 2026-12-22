---
"@shivaedev/quality": minor
---

### Breaking

- `effect/shared-error-classes` and `operations/old-form` are gone as rules. The Biome preset reports both as `biome/plugin`: a `TaggedError` with a tag that `@shivaedev/errors/taxonomy.ts` owns, and a `contract` that lists queries or commands. An app with baseline entries for the old ids runs `quality baseline write --rule biome/plugin` to record what is left, then `quality baseline prune` to drop the old entries.
- The plugin sees a contract called by name with a literal name and a list written as `queries:` or `commands:`, and a tag passed to a `TaggedError` constructor. It no longer sees a call through a namespace import, a class that sets `_tag` itself, or a subclass of a shared error.
- `@shivaedev/quality/sharedErrorCatalog.ts` is gone, and Quality no longer installs `@shivaedev/errors`.
- Biome's `noDoneCallback` is off, because Vitest passes no done callback and TypeScript rejects a call of one. Remove a suppression or exception that names it.
- `noDefaultExport` reports a default export typed as another tool's `Plugin`. A repository with such a file excepts it in `quality.config.ts`.
