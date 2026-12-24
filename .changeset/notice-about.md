---
"@shivaedev/feedback": patch
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: A notice can say what it is about. The offer of a new version has `about: "newVersion"`, so a `render` of your own can show it differently without comparing its words. You can set `about` on your own notices too.

### Changed

- `@shivaedev/feedback`: The question whether something is not working is a notice with `about: "feedback"`.
