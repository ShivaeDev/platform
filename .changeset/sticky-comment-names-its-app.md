---
"@shivaedev/github": minor
---

### Breaking

- `upsertStickyComment` requires `appId`, and only edits a comment that this GitHub App wrote. Without it, the comment of anyone who wrote the same marker could be edited. Pass `appId: yield* (yield* GitHubApp).appId()`.
