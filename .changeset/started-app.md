---
"@shivaedev/test-kits": minor
---

### Breaking

- `startedHost` takes the app and its web options instead of a composed host, and reads the sign-in from the app. Write `startedHost(app, web, { behindProxy, env })` for `startedHost(webHost(app, web), { auth, behindProxy, env })`. A host that migrated its database as it started runs `storyMigration(app, url)` from `@shivaedev/test-kits/host/storyMigration.ts` first, or uses `appTestDatabase(app)`.

### Added

- `startedHost` opens few database connections and takes `replacements`. Delete the copy of your app with a lower `maxConnections` and the code that puts the replacements in.
- `startedWorker(app, { env, replacements })` from `@shivaedev/test-kits/host/startedWorker.ts` starts the app's worker in a story. With `replacements: mail.mailerLayer` from `inbox()` it sends its emails to the story, so a story no longer builds a worker by hand or acts as a deployment to read them.
- `untilLogged` of a started host or worker waits for something it logs.
