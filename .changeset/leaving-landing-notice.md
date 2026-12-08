---
"@shivaedev/react": minor
---

### Added

- `leaving(effect, { notice })` from `useLeaveSession()` shows a notice on the page a visitor lands on after their session ends, such as "Your account was deleted." The signed-out app's `NoticeHost` publishes it when it mounts; a failed `effect` drops it.
