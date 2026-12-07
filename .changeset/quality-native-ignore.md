---
"@shivaedev/quality": patch
---

### Changed

- `@shivaedev/quality`: Gitignore patterns in `.gitignore` files, `exclude` and the naming and suite glob options are matched with Effect's `IgnoreFile` and `PathFilter` modules, and the package no longer depends on `ignore`.

### Fixed

- `@shivaedev/quality`: Outside a Git repository, an anchored line of a `.gitignore`, such as `/packages/app/build/gen.ts`, now applies inside a folder that a nested `.gitignore` re-includes with `!build/`, as Git applies it. The inventory had listed such a file.
