---
"@shivaedev/create-app": minor
---

### Added

- `@shivaedev/create-app`: `create-app update` rewrites your imports of what moved to another module, and names an import that is gone without a breaking change that says so.
- `@shivaedev/create-app`: `create-app update` runs `pnpm format` and `pnpm lint` once the types pass.
- `@shivaedev/create-app`: An app with React screens that is older than create-app 0.67.4 gets the screens of that last starter with React.

### Changed

- `@shivaedev/create-app`: `create-app resource` stops in an app with React screens, where it wrote pages for Effect UI that do not compile.
- `@shivaedev/create-app`: `create-app update` shows each type error once with its places, and what causes others first.
- `@shivaedev/create-app`: `create-app update` names the documents of your app, such as `AGENTS.md`, that speak of a name that is gone.
- `@shivaedev/create-app`: `create-app update` stops when pnpm could not install the new packages, and says how to undo it.
