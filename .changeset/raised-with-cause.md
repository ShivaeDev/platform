---
"@shivaedev/contract": patch
---

### Fixed

- An operation that fails with `Object.assign(new TitleTaken(...), { cause })` matches its generated file. The compiler no longer keeps asking for `pnpm generate`.
