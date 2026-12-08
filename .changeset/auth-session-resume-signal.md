---
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/contract`: `makeClient`'s `resumeWindow` option is gone, and its `resume` source now replaces the browser defaults instead of adding to them. Build one source with `appResume({ native, window })` from `resume.ts` and pass it as `resume`, so the window's visible `online`, `visibilitychange` and `pageshow` events still reach the client. `resumeSignal` takes that source, `resumeSignal(source)`, instead of `{ window, native }`; use `resumeSignal(browserResume())` for the current window and `resumeSignal(appResume({ native, window }))` for a native shell.

### Added

- `@shivaedev/react`: `authSession(read, { resume })` takes the same resume source as `makeClient`, so a native shell's session check asks again when the app comes back, together with its queries. Without it the check resumes on `browserResume()`, which now includes `pageshow`, such as a back-forward cache restore.
