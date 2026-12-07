---
"@shivaedev/quality": patch
---

### Changed

- Quality reads `packages` and `publicHoistPattern` from `pnpm-workspace.yaml` with Effect's YAML parser, so it accepts the YAML that pnpm accepts there, such as aliases and block scalars, and refuses the whole file when any part of it is not valid YAML, including duplicate keys and tab indentation.
- An unquoted negated pattern such as `- !**/fixtures/**` is now refused, because YAML reads it as a tag; quote it as `- '!**/fixtures/**'`, as pnpm requires.
- A list item that is not a string, such as `- 1` or `- true`, is now refused instead of read as text.
