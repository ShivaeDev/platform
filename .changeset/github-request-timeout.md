---
"@shivaedev/github": patch
"@shivaedev/pr-watch": patch
---

### Fixed

- `@shivaedev/github`: A REST call that GitHub never answers, or whose body never arrives, now fails with `GitHubTransportError` after thirty seconds instead of waiting forever.

### Changed

- `@shivaedev/pr-watch`: A GitHub request that never answers now reports `GitHub network error at <path>` from the GitHub client's own timeout, instead of `GitHub request timed out after 30 seconds` from pr-watch's timeout, which is removed.
