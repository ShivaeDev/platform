---
"@shivaedev/test-kits": minor
---

### Breaking

- The jobs of a `startedHost` follow the story's clock, and `host.timePasses` runs those that came due before it returns. It fails with `JobsCrashed` when one of them crashed. A host in a kit's `layer` still runs in real time, because it starts before any story. To move an app:
  - Delete a verb that sends a waiting job again so that it runs now, and call `host.timePasses` with the time the job waits. A story that let more time pass than a job waits now sees what the job did, so let it pass less.
  - Give `clock` to the `makePgBossTesting` of a separate worker in the same story: `makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) })`.
  - Replace a host starter of your own that calls `makePgBossTesting` itself with `startedHost(webHost(app, web), { auth, behindProxy, env })`. Delete its database lookup, `ConfigProvider`, port, sign-in secret, log recorder, address check, `clock` option and proxy headers. Your connection limit and `replacements` go into the app you hand to `webHost`, your settings into `env`, where `undefined` leaves one out, and a `ProcessConfigProvider` goes around the host with `Layer.provide`. Wrap your own `forwardingProxy` around `host.baseUrl` when people reach the app at another address.

### Fixed

- `makePgBossTesting().timePasses` no longer waits for a queue that only another runtime works, which ended in `PgBossWaitError` after 20 seconds.
