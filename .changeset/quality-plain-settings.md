---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: a rule's setting in `quality.config.ts` is only `{ options }`. Every rule always runs and always fails the check, so delete a setting that is just `"error"` and the `level` of the others.
- `@shivaedev/quality`: `baseline` and `extensions` are gone from `quality.config.ts`. The baseline is always `quality-baseline.jsonl`, and Quality reads every TypeScript and JavaScript file.
- `@shivaedev/quality`: a line of the baseline has no `reason`. Delete the field; write a permanent reason in `exceptions`.
