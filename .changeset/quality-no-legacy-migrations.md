---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `quality exceptions migrate` is gone, and a config with a `registry` key fails as invalid. Exceptions live only in `quality.config.ts`'s `exceptions`. A repository that still has a legacy registry runs `quality exceptions migrate` with `@shivaedev/quality` 0.90 first, then removes `registry` from its config.
- `@shivaedev/quality`: `quality baseline migrate` and its `--from` option are gone, and lint no longer looks for `quality/baseline.json` or `quality/baseline.jsonl`. A repository with a baseline in either earlier form runs `quality baseline migrate` with `@shivaedev/quality` 0.90 first.
