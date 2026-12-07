---
"@shivaedev/github": patch
---

### Fixed

- `@shivaedev/github`: A REST call that GitHub never answers, or whose body never arrives, now fails with `GitHubTransportError` after thirty seconds instead of waiting forever.
