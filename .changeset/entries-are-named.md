---
"@shivaedev/quality": minor
---

### Breaking

- `code/unused` no longer reads the calls of esbuild, Rolldown, Bun and `child_process` to find the files they start. Name such a file in `entries` of `quality.config.ts` if no import, package script or test reaches it. A dependency that only a bundler's `external` list names needs an exception for `code/unused`.
- `files/named-after-export` accepts any name for a file in `entries`, and no longer for the files it found in those calls.
- Biome's `noDefaultExport` no longer accepts a file that a `vitest --config` or `--reporter` option names, unless it is called `*.config.ts`.
