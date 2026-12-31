---
"@shivaedev/create-app": minor
---

### Added

- `create-app update` also works in an app that create-app did not make: it raises the packages, runs the checks and lists the breaking changes that concern the app.
- `create-app update` raises the libraries that you added for a package of the framework, such as `@better-auth/oauth-provider` or a Capacitor plugin, to the version that the package asks for.

### Changed

- A failed typecheck in `create-app update` shows one line per error and at most 30.
