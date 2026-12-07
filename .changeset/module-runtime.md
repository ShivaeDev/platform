---
"@shivaedev/react": minor
---

### Added

- A `clientModule` callback receives the module's connection as its second argument. The connection's `runtime` is the `AtomRuntime` the app's contract clients run on, so a screen that reads only time (through `useNow`) follows the app client's clock, a story's test clock included, without borrowing an unrelated operation's `.runtime`.
