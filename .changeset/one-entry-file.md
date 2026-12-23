---
"@shivaedev/build": minor
"@shivaedev/create-app": patch
"@shivaedev/deploy": minor
"@shivaedev/environment": minor
"@shivaedev/identity": patch
"@shivaedev/server": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `@shivaedev/server`: one file starts everything. Write `src/server/main.ts`:

  ```ts
  import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";
  import { Owner } from "#roles/Owner.ts";

  appCommands({
  	admin: Owner.name,
  	app: () => import("#server/app.ts"),
  	seed: () => import("#server/seed.ts"),
  	web: () => import("#server/web.ts"),
  });
  ```

  Leave out `admin` or `seed` if your app has no such thing. Then replace these scripts, whose names stay the same:

  ```json
  "admin:create": "node src/server/main.ts admin",
  "db:seed": "node src/server/main.ts seed",
  "db:setup": "node src/server/main.ts setup",
  "dev": "shivaedev-build dev",
  "migrate": "node src/server/main.ts migrate",
  "start": "node src/server/main.ts start",
  "worker": "node src/server/main.ts worker",
  ```

  Delete `server.ts`, `worker.ts`, `migrate.ts`, `dev.ts`, `setup-database.ts`, `run-seed.ts`, `admin/create.ts`, `admin/run.ts` and `writeAuthMigration.ts` from `src/server`. The commands read `.env.local` themselves. `setupDatabases` now takes the arguments of the command.
- `@shivaedev/build`: `shivaedev-build dev` replaces `runDevelopment` and starts `src/server/main.ts`.
- `@shivaedev/webhooks`: a `WebhookReceiptsSchema` that you provide around `webHost` and `migrateApp` no longer reaches the migration, so write `webhookReceipts({ schema })` in the registration that lists the table, and `Layer.succeed(WebhookReceiptsSchema, schema)` in its `services`. Nothing fails if you leave both out: the migration makes a new, empty `webhook_receipts` in the default schema, the route reads that one, and a delivery that the sender repeats runs its jobs a second time. With only one of the two, a new database answers every delivery with 503. An app without a schema of its own changes nothing.
- `@shivaedev/deploy`: `webService` and `workerService` build with Railpack and `pnpm build`, and start with `pnpm start` and `pnpm worker`. If yours are the same, delete `build` and `start` of both services in `.railway/project.ts`. A service that starts with the command of its Dockerfile now has to name it in `start`.

### Added

- `@shivaedev/server`: `node src/server/main.ts auth-migration` prints the migration that the sign-in needs, from the `auth` of the description. Without a command, `main.ts` lists what the app has.
- `@shivaedev/environment`: `localSettings` reads `.env.local` and never replaces a variable that is set.

### Fixed

- `@shivaedev/identity`: `pnpm admin:create` works on a developer's machine without `PUBLIC_URL` and `NODE_ENV`. Anywhere else it still names the setting that is missing.

### Changed

- `@shivaedev/create-app`: a new app has one entry file in place of eight.
