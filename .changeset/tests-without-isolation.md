---
"@shivaedev/quality": minor
"@shivaedev/test-story": patch
---

### Breaking

- `@shivaedev/quality`: `testProjects()` now sets `isolate: false`, so the test files a forked worker runs share one module graph instead of re-evaluating every import per file. To migrate, keep module-level state out of test files, kits and the modules they load, or reset it in the scope of the story that sets it; a test that passed only because each file started from fresh modules now sees what an earlier file on its worker left behind.

### Fixed

- `@shivaedev/test-story`: every DOM story starts and ends on a blank document at the environment's address, with the document requests and timers an earlier story left aborted and every React context back at its default value with no renderer mark. A story no longer sees the page, address or pending document work an earlier story or test file left in the shared window, a context read outside its provider no longer returns a value a server render left behind, and a browser render after a server render on the same worker no longer warns about multiple renderers.
