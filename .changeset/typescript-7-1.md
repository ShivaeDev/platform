---
"@shivaedev/create-app": patch
---

### Changed

- Generated apps typecheck with TypeScript 7.1.2. Their `minimumReleaseAgeExclude` also lists `typescript` and its platform packages, so an install accepts the pinned release while it is only days old.
