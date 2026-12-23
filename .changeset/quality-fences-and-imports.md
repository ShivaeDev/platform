---
"@shivaedev/quality": minor
---

### Changed

- `imports/manifest` accepts a devDependency in tests, test support, tooling and configs, wherever they stand. It no longer asks whether other code reaches the file, and it no longer reads exports that are `null`.
- A package that only holds things for tests is not test code by itself any more. Put its code in `test-support/`, or it counts as code that ships, for `imports/no-test-code` and `structure/max-lines` too.
- `imports/runtime` reads browser globals by name. It no longer reports `globalThis["document"]`, a global taken apart from `globalThis`, or a class that extends a DOM class.
- `imports/fences` refuses a package name that no workspace package has as `packages("name") is no workspace package`. Two workspace packages that share the name without their scope are both meant.
- `imports/fences` refuses `folders("packages/billing/")` with a slash at the end. Write `folders("packages/billing")`.
- `imports/fences` no longer refuses a blank name or reason, or a selector without names.
- `imports/admin-paths` counts a file as admin code when it imports a permission check of `@shivaedev` and a file of an `admin/` folder. The export name `adminRegistration` has no meaning any more.
- `imports/aliased` no longer checks `vi.unmock`, `vi.doUnmock` and `vi.importMock`, and it gives no other path for a relative import into `node_modules/`.
- `imports/cycles` reports a module that imports itself with the message of every other loop.

### Breaking

- `mayImportOnly(...).of(...)` of a fence is gone. Forbid the other modules by name: `.mayNotImport(folders("packages/billing/src").except(files("packages/billing/src/api.ts")))`.
