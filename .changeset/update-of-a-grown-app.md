---
"@shivaedev/create-app": patch
---

### Changed

- `update` merges `package.json` and the catalogs in `pnpm-workspace.yaml` setting by setting, so a package or a script that you added no longer conflicts with the starter's next to it. A conflict there stopped pnpm, and the update could not install or check anything. What you changed stays, a version only goes up, a pin that nothing refers to goes, and the update prints each setting where the starter now has something else.
- `package.json` of a new app names `src/client/ui/*.tsx` as one entry under `quality.toolOwned`, so a component you add with shadcn needs no entry.

### Fixed

- `update` keeps a starter file that your own code imports, such as `src/client/ui/switch.tsx`, after the starter has dropped it. It deleted the file, and the typecheck failed.
