---
"@shivaedev/react": minor
"@shivaedev/mcp": patch
---

### Added

- `@shivaedev/react`: `useCopy()` from `@shivaedev/react/client/useCopy.ts` copies a text to the clipboard and says whether it worked, for one button. Delete your own `navigator.clipboard.writeText` adapter.

### Fixed

- `@shivaedev/mcp`: A new personal token no longer says "Copied." because the person copied an earlier one.
