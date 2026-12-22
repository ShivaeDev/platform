---
"@shivaedev/test-story": minor
---

### Breaking

- `memberScreens` and `MemberScreen` are gone. Give each person their own `httpVisitor`, `render` and `screenDriver`, and open the dialog of one person at a time, because a driver finds every open dialog in the document.
- `mountApp` is gone. Create the app in the kit's `create`, then `yield* render(<App app={app} />)` from `client/adapters/react.ts`.
- `untilAtom` and `AtomFailed` are gone. Wait with `until(AtomRegistry.toStream(registry, atom), matches, { name })`.
- `lineSignals` is gone. Wait with `until` over the child process's native output stream, as in `child.stdout.pipe(Stream.decodeText, Stream.splitLines)`.
- `genreTags` and `GenreTag` are gone, and a kit no longer tags its stories. Remove `tags: genreTags(...)` from the Vitest config and choose a kit's stories by name, as in `-t "Bakery Story: "`.
- `captureReactWarnings`, `ReactWarnings` and `ReactWarningsReadout` are gone. A page story fails on every React warning, so fix the warning. For an error that the story expects, pass `yield* expectCaughtError(matches)` as the root's `onCaughtError`.
- `greaterThan` is gone. Use `atLeast` with the next number.
- `screenDriver` no longer takes `loadingTimeoutMs`. A wait still lasts up to 10 seconds while the page is loading; pass `timeout` to the one wait that needs another limit.
- `describeSpan` is no longer exported. Read the same words from `spansNamed(name)` of a `spanRecorder`.

### Changed

- The function in a row of `outcomes` may return a plain value as well as an Effect, so `() => text()` works like `() => savedNotes()`.
- When a kit fails to start because `window` is not defined, the failure says to name the test file `*.dom.spec.ts`.
