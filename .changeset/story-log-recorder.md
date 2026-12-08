---
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: `logRecorder` from `server/logRecorder.ts` records a story's log lines with their level, message, cause, annotations and trace id, and stops recording when the story's scope closes, like `spanRecorder`. Its `layer` installs the recording logger; it leaves the minimum log level to the kit.
