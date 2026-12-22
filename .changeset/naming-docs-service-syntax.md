---
"@shivaedev/quality": patch
---

### Changed

- `files/named-after-export`, `docs/references`, `effect/service-definition-assembly` and `effect/service-folders` read modules with TypeScript 7.
- The `Compiler` service's `sourceTrees` takes files with only a `path` and a `text`, and keeps the type of the files it is given.
