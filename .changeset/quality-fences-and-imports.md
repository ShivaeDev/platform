---
"@shivaedev/quality": minor
---

### Changed

- `imports/manifest` accepts a devDependency in tests, test support, tooling and configs, wherever they stand. It no longer asks whether other code reaches the file, and it no longer reads exports that are `null`.
- A package that only holds things for tests is not test code by itself any more. Put its code in `test-support/`, or it counts as code that ships, for `imports/no-test-code` and `structure/max-lines` too.
- `imports/runtime` reads browser globals by name. It no longer reports `globalThis["document"]`, a global taken apart from `globalThis`, or a class that extends a DOM class.
- `imports/fences` refuses a package name that no workspace package has as `packages("name") is no workspace package`. Two workspace packages that share the name without their scope are both meant.

### Breaking

- `mayImportOnly(...).of(...)` of a fence is gone. Forbid the other modules by name: `.mayNotImport(folders("packages/billing/src").except(files("packages/billing/src/api.ts")))`.
