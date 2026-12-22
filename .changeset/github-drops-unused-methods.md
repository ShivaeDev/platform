---
"@shivaedev/github": minor
---

### Changed

- `tableCell` always protects its text with a code span.

### Fixed

- A page of `GitHub.list` decodes to the type of its Schema in an installed package. Its published declaration named a missing type parameter, so `page.decode(...)` was `any`.

### Breaking

- `GitHub` no longer has `createCheckRun`, `updateCheckRun`, `findLatestCheckRun` and `upsertCheckRun`, and `checkRunSchemas.ts` is gone. Use `write("POST", "/repos/{owner}/{repo}/check-runs", …)` to create a check run, `write("PATCH", …)` to update one and `listBounded` with `arrayKey: "check_runs"` to find one, each with a Schema of the fields you read.
- `GitHub.listPages` is gone. Use `list(path)` and decode each page with `page.decode(Schema.Array(Item))`, or `listBounded` for an envelope or for skipping invalid items.
- `GitHub.bytes` is gone. Use `text` for a text body and `downloadArtifactArchive` for an artifact.
- `GitHub.getUser` is gone. Use `read("/user")` or `read("/users/{username}")` with your own Schema.
- `GitHubApp.viewerRepositories` is gone. An application that needs it reads `/installation/repositories` and `getCollaboratorPermission` through `GitHubApp.installation(id)`.
- `githubApp` no longer looks up an installation from `owner` and `repository`. Pass `installationId`; without one the client signs App JWTs. `GET /repos/{owner}/{repo}/installation` with such a client returns the ID.
- `upsertStickyComment` no longer takes `author`. A GitHub App passes `appId` to edit only its own comment.
- `tableCell` no longer takes a format. Its result is what `tableCell(text, "code")` returned.
- `ListOptions` moved from `pagedLists.ts` to `ListOptions.ts`.
