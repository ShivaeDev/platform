---
"@shivaedev/github": minor
---

### Added

- `@shivaedev/github/answerStrings.ts` exports the capped string Schemas the response Schemas use: `Login` (39 characters), `Word` (32), `Name` (255), `Url` (2048), `Sha` (64) and `Path` (4096). Reuse them for your own GitHub response Schemas.

### Breaking

- `@shivaedev/github`: GitHub response Schemas cap their identifiers, so an answer that decoded before now fails with `Schema.SchemaError` when a field is over its cap. This covers `User`, `Issue`, `PullRequestFile` and `CollaboratorPermission` in `repositorySchemas.ts`, `Commit`, `CommitDetail`, `Comparison` and `GitTree` in `gitSchemas.ts`, `CheckRun` in `checkRunSchemas.ts`, `PullRequestComment` in `stickyCommentSchemas.ts` and the answers `viewerRepositoryAccess` reads. Logins are capped at 39 characters; permissions, types, statuses, tree modes and timestamps at 32; role, label, repository and check run names and commit author names and emails at 255; URLs at 2048; SHAs at 64; and paths at 4096. Bodies, commit messages and patches stay bounded by the response byte limit. Handle the `SchemaError` where an over-cap answer should be skipped, for example with `onDecodeError: "skip"` on a list.
- `@shivaedev/github`: `CollaboratorPermission` makes `roleName` optional and `user` optional and nullable, matching GitHub's schema, which allows a null user, and older GitHub Enterprise Server answers without `role_name`. Code that reads `roleName` or `user` from `getCollaboratorPermission` handles `undefined`, and `null` for `user`; code that reads only `permission` needs no change. An application that decodes the collaborator-permission endpoint with its own Schema can call `GitHub.getCollaboratorPermission(owner, repo, username, byteLimit?)` instead.
