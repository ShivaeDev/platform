---
"@shivaedev/quality": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/quality`: `testProjects()` now sets `isolate: false`, so the test files a forked worker runs share one module graph instead of re-evaluating every import per file. To migrate, keep module-level state and Vitest hooks out of kits and the modules they load, and move them into the kit's `create` or the story's scope. A module evaluates once per worker, so a hook or `vi.mock` it registers reaches only the first test file that loads it, and a test that passed only because each file started from fresh modules now sees what an earlier file on its worker left behind.
- `@shivaedev/test-story`: every DOM story now fails when it logs a console error other than React's warning about an update outside `act`, when an error boundary catches an error it did not declare, when an error it declared never arrives, or when it leaves `console.error` replaced. Declare an expected boundary error with `yield* expectCaughtError(matches)` from `@shivaedev/test-story/server/reactWarningGuard.ts`, an Effect that reads the story's guard. To migrate, drop `expectNoReactWarnings()` from kit modules and pass the handler `yield* expectCaughtError(matches)` returns instead of the one its `expectCaughtError` returned; keep `expectNoReactWarnings()` in spec files of tests that are not stories.

### Added

- `@shivaedev/test-story`: `inServerRender(effect)` from `@shivaedev/test-story/server/domDocument.ts` resets React's contexts after a kit renders the server's markup in the story's process, so the browser render that follows in the same story reports no second renderer.

### Fixed

- `@shivaedev/test-story`: every DOM story starts and ends on a blank document at the environment's address, with the document requests and timers an earlier story left aborted and every React context back at its default value with no renderer mark. A story no longer sees the page, address or pending document work an earlier story or test file left in the shared window, a context read outside its provider no longer returns a value a server render left behind, and a browser render after a server render on the same worker no longer warns about multiple renderers.
