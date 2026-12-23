---
"@shivaedev/contract": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: text that somebody typed for one person no longer comes back in the same form for another person. `useCreate` and `useEditor` now keep the text of each subject of `forSubject` apart. Text that was kept for a subject before this version does not come back.
- `@shivaedev/contract`: an operation from `forSubject` carries its `subject`.
