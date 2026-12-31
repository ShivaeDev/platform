---
"@shivaedev/test-kits": minor
---

### Added

- `openedApp({ App, host, modules, route, visitor })` from `@shivaedev/test-kits/react/adapters/openedApp.ts` opens the whole app in a story as one visitor's browser, with a driver that settles and syncs, and with replies that the story can hold. Delete the kit code that connects `domFetch`, `makeAuth`, `clientApp`, `connectionActivity` and `render`. The page's timers follow the story's clock, so a story that waited in real time for a search box or a retry now lets the time pass with `TestClock.adjust`.
