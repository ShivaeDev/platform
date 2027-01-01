# @shivaedev/deploy

Describes your app for Railway: a PostgreSQL database with backups, a web server that migrates before it starts, and a worker that finishes its jobs before it stops. You name the services, their variables and the database's limits, and everything else has a value that works.

```ts
// .railway/railway.ts
import { Effect } from "effect";
import { volume } from "railway/iac";
import { defineRailway } from "@shivaedev/deploy/adapters/railway/define.ts";
import { databaseService } from "@shivaedev/deploy/railway/databaseService.ts";
import { webService } from "@shivaedev/deploy/railway/webService.ts";
import { workerService } from "@shivaedev/deploy/railway/workerService.ts";

export default defineRailway((ctx, project) =>
	Effect.gen(function* () {
		const { database, resources } = yield* databaseService("Postgres", {
			limits: { cpu: 2, memoryBytes: 1_073_741_824 },
			volume: volume("postgres-volume"),
		});
		const env = { DATABASE_URL: database.env.DATABASE_URL };
		return project(ctx.projectName ?? "my-app", { resources: [...resources, webService("web", { env }), workerService("worker", { env })] });
	}),
);
```

[Put your app on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md) takes an app from the starter to its first public address, and says what a push after it does.

## Change the web server or the worker

Both take Railway's own service options, and what you write replaces the value from here; in `env` and `deploy` the rest stays. Secrets come from the project's shared variables, never from this file:

```ts
const web = webService("web", {
	env: {
		BETTER_AUTH_SECRET: ctx.shared.BETTER_AUTH_SECRET,
		DATABASE_URL: database.env.DATABASE_URL,
		PUBLIC_URL: ctx.shared.PUBLIC_URL,
	},
	deploy: { limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } } },
});
```

**If you set `drainingSeconds` yourself, stay at 90 or more for the web server and 75 for the worker.** With less, Railway kills jobs in the middle. It waits no longer than the process needs, so a high number costs nothing.

If you write a `startCommand`, start `node` and not `pnpm`, which stays beside the app and takes about 50 MB that you pay for. A second web server that should not migrate gets `deploy: { preDeployCommand: [] }`.

## Use the disk you already have

For a project that is on Railway already, take the volume's name from the dashboard, and its region and size from `railway config pull --json`, which prints them and writes no file:

```ts
volume("postgres-volume", { region: "europe-west4-drams3a", sizeMB: 50_000 });
```

**Another name makes a new, empty disk,** and without the region and the size a plan wants to clear both. The database itself runs in the `region` that you give to `databaseService`.

## Give the app a bucket

A [bucket](https://docs.railway.com/storage-buckets) is Railway's own resource, and `ref` hands its variables to a service:

```ts
import { bucket, ref } from "railway/iac";

const files = bucket("files", { region: "ams" });
const web = webService("web", {
	env: {
		ACCESS_KEY_ID: ref(files, "ACCESS_KEY_ID"),
		BUCKET: ref(files, "BUCKET"),
		ENDPOINT: ref(files, "ENDPOINT"),
		REGION: ref(files, "REGION"),
		SECRET_ACCESS_KEY: ref(files, "SECRET_ACCESS_KEY"),
	},
});
```

Put `files` into the project's `resources` as well. The app reads these five with [`@shivaedev/files`](https://github.com/ShivaeDev/platform/tree/main/packages/files#readme). A bucket stays in the region in which it was made.

## Backups

Railway backs the disk up every day, week and month. `backupSchedules` on the volume chooses others, as in `{ ...volume("postgres-volume"), backupSchedules: ["DAILY"] }`.

**Plan and apply with Railway CLI 5.85.2 or newer,** because some older versions leave the backups out without a message. [Bring a database back from a backup](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/bring-a-backup-back.md) has the steps for the day you need one.

**Railway's point-in-time recovery and high availability do not work with this database,** because both need a start command of their own. Turn them off before you apply this to a database that has them.

## Updates of PostgreSQL

A new database takes updates within its major version by itself. **Railway does not turn that on for a database that already runs,** and `railway config plan` does not say so. Do it once in the service's settings, under **Source > Configure Auto Updates**.

When `railway config plan` stops with `PostgresImageRefused` and names an `ENTRYPOINT`, a new image starts in another way than this package expects. Update this package.

## Install

An app from `pnpm create @shivaedev/app` has it. Another one adds it with:

```sh
pnpm add --save-dev @shivaedev/deploy railway
```
