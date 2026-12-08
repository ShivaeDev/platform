---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: `authSession` now checks an answered session again on every resume signal its runtime's `ResumeSource` reports, so a session the server ended while the app was away, such as through a sign-out on another device, answers signed out when the app comes back. Before, a resume restarted the check only while it had not answered. An application that subscribed to `resumeSignal(runtime)` itself and called the session's `refresh` on each resume, as Marginalia's `App.tsx` does to work around this, can delete that effect.
