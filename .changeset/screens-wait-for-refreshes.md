---
"@shivaedev/contract": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/contract`: `activityScreenSignal(activity)` stays pending until the client has finished all of its own work, now also a refresh or retry of a loaded query and every other finite call, so a story that settles after such an action reads the new value. A story may wait longer than before, and one whose query refreshes for ever, or that settles while it holds such an answer, fails with "The screen did not settle". The `settled` argument is gone: delete the `isClientIdle` you passed and any second wait after a refresh. A story that holds an answer reads the screen through a driver without `activity`.
- `@shivaedev/test-kits`: `connectionActivity(app)` returns `activity` as the screen signal itself, with the same wait. Pass `activity` where you called `activity()` or `activity(isClientIdle)`.
