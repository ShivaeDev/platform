---
"@shivaedev/quality": minor
---

### Quality rules

- `tests/checks-something` reports a test that expects nothing, or only something about a constant, so it passes whatever the code does.
- `manifests/replaced-packages` reports a library in an application whose job Platform already does, such as `zustand`, `react-hook-form`, `axios`, `zod`, `drizzle-orm`, `bullmq` or `jest`, and names what to use instead. An application that keeps one lists its `package.json` under `exceptions` with the reason.
- `boundaries/raw-sql` reports `sql.unsafe` and `sql.literal` in an application when their text isn't written out in the same file, because a person's text could become SQL there.
- `effect/failure-honesty` also reports `Effect.option`, `Effect.orElseSucceed`, `Effect.ignore` and `Effect.ignoreCause` where the database can fail, because an unreachable database then looks like an empty list. An ignore that logs is accepted. This half needs types, so a local lint leaves it to CI and `quality lint --full`.

### Changed

- The findings for `any`, a promise nobody waits for, `try`, `fetch` and a replaced package such as `axios` say how to repair them.
