---
"@shivaedev/react": patch
"@shivaedev/mcp": patch
---

### Fixed

- `@shivaedev/react`: When the browser refuses to copy, `useCopy` shows the notice "Could not copy. Select the text and copy it yourself." Before, it showed nothing. `copy.cause` holds a `CopyRefused` in place of an `UnknownError`.
- `@shivaedev/mcp`: The pages for connected apps and personal tokens say in the same notice that a copy failed.
