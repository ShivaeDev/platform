---
"@shivaedev/quality": patch
---

### Changed

- `effect/service-parameters`, the `comments/*` rules, `suppressions/no-inline` and `boundaries/http-status` now read your code through TypeScript 7. They report the same findings as before. Quality now installs `typescript` 7.1.2 beside the TypeScript 6 API that its other rules still use.
