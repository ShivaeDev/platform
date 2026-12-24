---
"@shivaedev/quality": patch
---

### Changed

- The pre-commit hook also checks the comment rules, such as `comments/max-per-file` and `comments/no-pr-reference`, on the staged files.
- `quality lint` prints the entry for a permanent exception once below the findings of a rule, with the first file as the example, and no longer behind every finding.
