---
"@shivaedev/github": minor
---

### Added

- Read one pull request with `GitHub.getPullRequest(owner, repo, number, byteLimit?)`, decoded as `PullRequest` with its state, `merged` and `draft` flags, head and base refs and SHAs, merge commit SHA, author and timestamps.
- Decode an issue's `state_reason` as `stateReason` in `getIssue` and `listIssues`: `null` on an open issue and a string such as `not_planned` on a closed one.
