---
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/identity`: Nothing checks an idle connection every 30 seconds any more. The session and the guard's own rule (a permission, an account permission, a delegation rule) are checked before each update of a live query. Somebody who was signed out on another device keeps seeing what is already on the screen until the next change, the next request or the return to the tab, and never gets anything newer. A `stream()` that a handler writes itself is checked at its start and then runs until one side ends it: a stream that must notice an ended session asks for it itself.
- `@shivaedev/identity`: `revalidateStream`, `recheckSession`, `currentSessionContext`, `SocketSession`, `makeSocketSession`, `revalidateSession`, `SessionSnapshot`, `SubjectRecheck` and `socketMonitor` are gone. A custom authentication middleware pipes its effect through `recheckEachUpdate(rpc, userId, lookup)` from `server/recheckEachUpdate.ts`, also under `appHost`: without it a live query keeps the access it started with.
- `@shivaedev/server`: The host no longer closes a phone's open socket when its session ends, and a socket whose first frame names an ended or unknown session opens. Each call and live query on it answers `Unauthorized`, or `AuthUnavailable` while the session storage is down, as in a browser. Code that waited for close code 1011, or for 1008 after a sign-out, reads those failures instead.

### Fixed

- `@shivaedev/server`: An app that is open on a phone asks its person to sign in when a reconnect finds the session ended. It used to stay on "reconnecting" until the person left the app and came back.
