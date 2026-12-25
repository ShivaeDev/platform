---
"@shivaedev/github": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/github`: `getIssue`, `getPullRequest`, `getCommit`, `compareCommits`, `getTree`, `getCollaboratorPermission`, `write`, `graphql` and the lists no longer take a byte limit, and `GitHubConfig` has no `responseByteLimit`. Every answer may now hold 32 MiB, so remove the limits you passed. `read` still takes a lower one as its second argument.
- `@shivaedev/github`: `list` is gone. Use `listBounded`, which decodes the items and takes the number of pages, or `listIssues`, `listCommits` and `listPullRequestFiles`.
- `@shivaedev/github`: `listIssues`, `listCommits` and `listPullRequestFiles` take no `onDecodeError` and no `arrayKey`, and `listPullRequestFiles` no `query`. If you need one of them, call `listBounded` with the path.
- `@shivaedev/github`: `graphql` answers without `body`. Read the answer with `decode`, which gives `data` and `errors`.
- `@shivaedev/github`: The `beforeRequest` hook and `observations()` are gone. A spent rate limit fails with `GitHubRateLimited` and its `retryAt`. To see what is left, call `read("/rate_limit")`, which GitHub does not count.
- `@shivaedev/github`: `GitHubToken.layerOrCli()` and `GitHubTokenError` are gone. Set `GH_TOKEN`, for example with `GH_TOKEN=$(gh auth token)`, and use `GitHubToken.layer()`.
- `@shivaedev/github`: GraphQL calls go to `/graphql` on the client's own `apiUrl`. The `apiUrl` option of a single call and the other address of a GitHub Enterprise server are gone.
- `@shivaedev/github`: `GitHubArtifactExtractionError` has no `reason`. It always means that the archive cannot be read.
- `@shivaedev/github`: Import `PullRequestComment` from `PullRequestComment.ts` instead of `stickyCommentSchemas.ts`, which is gone with the `StickyComment` schema.
- `@shivaedev/test-kits`: `fakeGitHubApp` takes no `prefix`. Its routes start at the root, as on GitHub.

### Fixed

- `@shivaedev/github`: A page of a hundred long issues, or the file tree of a large repository, no longer fails because it is over 1 MiB.
- `@shivaedev/github`: Each client keeps at most 64 MiB of GitHub's answers in memory.
