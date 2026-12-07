---
"@shivaedev/quality": minor
---

### Added

- `manifests/application` reports an application whose `pnpm-lock.yaml` resolves any `@shivaedev/*` package at more than one version, naming each version and the direct dependencies that bring it. Two versions load two copies, and checks such as `instanceof` against one copy's error classes silently fail for the other's. Move the named dependencies to the release that matches platform, or remove those platform already brings.
