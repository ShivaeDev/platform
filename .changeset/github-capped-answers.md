---
"@shivaedev/github": minor
---

### Added

- `@shivaedev/github/answerStrings.ts` exports the capped string Schemas the response Schemas use: `Login` (39 characters), `Word` (32), `Name` (255), `AuthoredName` (1024), `Url` (2048), `Sha` (64) and `Path` (4096). Reuse them in your own GitHub response Schemas. An application that decodes the collaborator-permission endpoint with its own capped Schema can call `GitHub.getCollaboratorPermission(owner, repo, username, byteLimit?)` instead.

### Breaking

- `@shivaedev/github`: GitHub response Schemas cap their strings, so an answer that decoded before now fails with `Schema.SchemaError` when one of these fields is over its cap:
  - `User`: `login` (39), `type` (32), `avatarUrl` and `htmlUrl` (2048).
  - `Issue`: label names (255), `htmlUrl` and `pullRequest.url` (2048), `createdAt`, `updatedAt` and `closedAt` (32), and its `user`.
  - `PullRequestFile`: `filename` and `previousFilename` (4096), `sha` (64) and `status` (32).
  - `CollaboratorPermission`: `permission` (32), `roleName` (255) and its `user`.
  - `Commit`, `CommitDetail` and `Comparison`: commit author and committer `name` and `email` (1024), commit, parent and tree SHAs (64), their URLs and `htmlUrl` (2048), commit dates (32), and their users and files.
  - `GitTree`: `sha` and entry SHAs (64), entry `path` (4096), entry `mode` (32) and its URLs (2048).
  - `CheckRun`: `name` (1024) and `detailsUrl` (2048).
  - `PullRequestComment`: the author's `login` (39) and `type` (32).
  - `GitHubApp.viewerRepositories`: the account login and repository owner logins (39), repository names (255), repository `htmlUrl` (2048) and the collaborator permission (32).
- One over-cap value fails the whole answer or list page. Issue and comment bodies, commit messages, patches and check-run output stay bounded only by the response byte limit. To migrate, handle `Schema.SchemaError` where an over-cap answer should be skipped, for example with `onDecodeError: "skip"` on a list.
