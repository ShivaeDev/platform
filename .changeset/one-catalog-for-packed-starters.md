---
"@shivaedev/create-app": minor
---

### Changed

- `create-app update` asks Git once for the hashes of all starter files instead of once per file.
- `create-app` no longer refuses the folder names `node_modules` and `favicon.ico` or names longer than 214 characters.

### Breaking

- `packTemplate` always writes the framework versions to a `framework` catalog under `catalogs:`. A template needs a `pnpm-workspace.copy.yaml` that has no `catalogs:` section of its own.
