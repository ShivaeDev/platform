---
"@shivaedev/create-app": patch
"@shivaedev/quality": patch
---

### Changed

- `@shivaedev/create-app`: The `pnpm-workspace.yaml` of a new app is shorter. The override for `@effect/platform-node-shared`, the trust exception for `semver@6.3.1` and the build approval for `esbuild` are gone, because no dependency of a new app needs them any more. An existing app on Effect 4.2 can delete the override too.
- `@shivaedev/quality`: `quality fix` adds the missing `with { type: "json" }` to an import of a JSON file. It used to report the import only.
