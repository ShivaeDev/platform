---
"@shivaedev/quality": patch
---

### Changed

- Workspace patterns and the `files` of `files/ascii` are matched by Node's `path.matchesGlob`, so extended globs, brace ranges and escapes work instead of being refused. A pattern with an unclosed `{` or `[` no longer fails; it matches nothing.
