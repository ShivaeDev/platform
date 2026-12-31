---
"@shivaedev/create-app": minor
---

### Added

- A new app takes no version of a package before it is 7 days old, to be safe from hacked releases. `create-app update` adds the same `minimumReleaseAge` to your app if it has none, and replaces younger versions in its lockfile with older ones that it names. Packages of `@shivaedev` and TypeScript are exempt.

### Changed

- After a typecheck that finds more than 30 errors, `create-app update` prints only those that can cause the others.
