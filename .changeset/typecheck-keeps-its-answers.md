---
"@shivaedev/quality": patch
---

### Changed

- `tsc` keeps its last answers in `node_modules/.cache/typescript` for a project that extends `tsconfig/app.json`, so a repeated typecheck checks only what a change can affect.
