---
"@shivaedev/github": minor
---

### Fixed

- `createCheckRun`, `updateCheckRun`, `findLatestCheckRun` and `upsertStickyComment` encode the owner and repository into their own path segments, so an owner such as `acme/../evil` can no longer address another repository's API path.

### Added

- `verifyWebhook` is traced as `GitHub.verifyWebhook`, and a GitHub App installation-token exchange as `GitHub.installationToken`.
