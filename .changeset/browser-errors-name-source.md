---
"@shivaedev/build": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/build`: `vite build` leaves a map to the source files beside each script of the app, without the source text. Libraries and builds for installed apps get none.
- `@shivaedev/server`: Name the source file and line of an error in the browser, such as `src/client/notes/NoteCard.tsx:21:9`, in the log, on the Errors page and in the mail. The host never sends the maps.
