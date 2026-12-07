---
"@shivaedev/test-kits": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/test-kits`: `connectionActivity(app)` from `@shivaedev/test-kits/contract/adapters/connectionActivity.ts` wraps a `clientApp` and returns `{ app, activity }`. Render `app` and pass `activity()` to `screenDriver`'s `activity` beside the kit's pending and transport signals; `settle()` then waits for each command to be reflected on the connection the app made last, including after sign-in, sign-out or a session change. It replaces a kit's own connection recording and step-by-step settling.

### Changed

- `@shivaedev/skills`: The story-testing skill names `connectionActivity` as the way a `SessionApp` screen kit settles on command reflection.
