---
"@shivaedev/github": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/github`: The scope of an App installation no longer takes `repositoryIds`. Name the repositories with `repositories: ["widgets"]`.
- `@shivaedev/test-kits`: `fakeGitHubApp` no longer records `repositoryIds` in the token requests and scopes it shows.
