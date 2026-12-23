---
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/create-app`: `pnpm add` in a generated app writes the package's exact version into the catalog and `catalog:` into `package.json`, as Quality asks.
- `@shivaedev/create-app`: `pnpm add --save-catalog-name=framework @shivaedev/<name>` adds another piece of Platform to the pins that `create-app update` raises.
