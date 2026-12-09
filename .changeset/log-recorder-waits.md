---
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: `logRecorder` gives each recorded line the `spanId` of the span it was written in and the labels and start times of its Effect log spans as `logSpans`.
- `@shivaedev/test-story`: `logRecorder`'s `untilLogged(matches, { name, timeout })` waits up to a live-time deadline until a recorded line matches, ends at once with a matching line that is already recorded, and fails with `SignalNotReceived` when the recorder's scope closes first. A kit that must act the moment a line is logged uses it instead of a logger of its own.
