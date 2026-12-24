---
"@shivaedev/mcp": patch
"@shivaedev/react": minor
"@shivaedev/site": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/react`: `useComputer()` from `client/useComputer.ts` says whether somebody sits at a computer, which is a window of at least 1024 px with a mouse, and the `computer:` classes apply there. An app on `@shivaedev/build` has the classes without an import, and can delete its own hook and `@custom-variant`.
- `@shivaedev/test-story`: `atComputer()` of the screen driver puts the person at a computer until the story ends.

### Changed

- `@shivaedev/mcp`: The connected apps page is as wide as an account page, 42rem, instead of a narrow strip in a wide window.

### Breaking

- `@shivaedev/site`: `AppFrame` and its styles are gone. An app uses the window of a computer itself: put its menu at the left and its content beside it with the `computer:` classes, or `useComputer()`, of `@shivaedev/react`. Then remove `<AppFrame />` and what kept clear of it.
- `@shivaedev/test-story`: A story's page starts in a window of 390 by 844, like a phone's, instead of 1024 by 768. A story about a wide page calls `atComputer()` first, and a kit that made the window small itself no longer has to.
