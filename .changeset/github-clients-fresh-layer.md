---
"@shivaedev/github": patch
---

### Fixed

- `@shivaedev/github`: An application graph that provides `GitHub.layer` beside `githubApp` no longer hands that memoized client to every installation. `withInstallation` and the App's own client now build their own `GitHub` service, so installation requests carry their installation token instead of the App JWT and no longer fail with 401.
