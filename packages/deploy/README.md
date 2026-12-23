# @shivaedev/deploy

Railway applications repeat the same database wiring, backup, migration, proxy and worker shutdown settings. Small database, web and worker pieces keep those conventions together while each application supplies its own services and resource limits.

## Describe your application

```ts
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
			volume: volume("postgres-data"),
		});
		const web = webService("web", { start: "pnpm start", env: { DATABASE_URL: database.env.DATABASE_URL } });
		const worker = workerService("worker", { start: "pnpm worker", env: { DATABASE_URL: database.env.DATABASE_URL } });
		return project(ctx.projectName ?? "my-app", { resources: [...resources, web, worker] });
	}),
);
```

[Put your app on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md) takes an app from the starter through its first deploy, and says what happens on every push after it.

`defineRailway` runs the Effect config when Railway evaluates it and provides Effect's fetch `HttpClient`. `databaseService` returns an Effect that reads the image startup metadata from the registry through the `@shivaedev/http` read client. It fails with `PostgresImageRefused` from `railway/PostgresImageRefused.ts` if the startup chain changed or a registry request fails, including one that has not answered after thirty seconds. It yields `database`, whose `env.DATABASE_URL` web and worker services reference in their own `env`, and `resources`, which holds the database and its volume for the project.

## Choose the database settings

`databaseService` checks the Postgres image startup metadata before yielding its definition. It takes a name, required `limits.cpu` and `limits.memoryBytes`, Railway's native `region` and a native `volume(...)` definition. Limits become `deploy.limitOverride.containers`. The returned `database` remains editable for other Railway settings.

`resources` declares the database and a standalone volume, with no attachment or mount on the service. For a project that already has the volume, take its name from the Railway dashboard and its size from `railway config pull`, which writes it as the database's `volume` option:

```ts
volume("postgres-volume", { sizeMB: 50_000 });
```

Another name declares a new, empty disk. The volume sits in the database's `region`, grows without a restart (`allowOnlineResize`) and alerts at 80, 95 and 100 percent usage. A setting named on the volume replaces its default.

### Backups and image updates

`databaseService` declares daily, weekly and monthly [backups](https://docs.railway.com/volumes/backups) of the database's volume, and [updates of the Postgres image](https://docs.railway.com/deployments/image-auto-updates) within its major version at any time. Railway owns when a backup runs and how long it is kept. To choose other backups, name them on the volume:

```ts
databaseService("Postgres", { limits, volume: { ...volume("postgres-data"), backupSchedules: ["DAILY"] } });
```

The list is complete: `railway config plan` marks a live schedule that it leaves out as a destructive removal. Plan and apply with Railway CLI 5.85.2 or newer; some older versions ignore the backups without a message.

Railway's CLI sends the image updates only when it creates the database, and `railway config plan` shows no difference for one that already runs. Turn them on there once, with **Configure Auto Updates** in the Source section of the service's settings.

### Page-cache trimming and startup

Railway bills container `memory.current`, which includes the Linux file cache. A table scan can leave hundreds of megabytes of clean cached file pages even when Postgres is idle. With small `shared_buffers`, this cache also serves normal queries, so trimming it on every check would discard useful pages.

The start command launches a background loop that checks `/sys/fs/cgroup/memory.current` every 30 seconds. When usage exceeds 262,144,000 bytes (250 MiB), or 900 seconds have passed since the last trim, it runs `find "$PGDATA" -type f -exec dd iflag=nocache count=0 status=none if={} \;`. Each invocation asks Linux to discard clean cached pages for that file with `posix_fadvise(DONTNEED)`; dirty pages remain. The first check also trims when the system epoch is already beyond the fallback interval.

The loop runs in the background while the shell immediately executes Railway's own startup chain:

```sh
/usr/bin/tini -g -- /usr/local/bin/wrapper.sh postgres -p 5432 -c "listen_addresses=*"
```

A Railway start command replaces the image ENTRYPOINT. Before returning the database definition, the helper reads the public GHCR manifest and each Linux image config, then checks ENTRYPOINT and CMD against this chain. A changed chain or registry failure stops plan/apply with an error. Keep registry access available from the machine that evaluates the IaC file. Railway's automatic image updates run independently of that evaluation; run plan again to check an updated image before the next IaC apply.

This custom start command is incompatible with Railway PITR and HA. Use the scheduled volume backups instead. When migrating a service that already uses PITR or HA, disable those features in Railway before applying this command and remove the old PITR option, archive settings and pgBackRest setup from application configuration.

Applications declare their Postgres server settings once as `database.settings` in the description that server starts them from. SQL applies them at startup only with Railway’s deployed-replica variable `RAILWAY_REPLICA_ID` ([Railway variables](https://docs.railway.com/reference/variables)). `railway run` service variables alone do not qualify. Destination port 55432 is always excluded, even with all Railway variables present, to protect shared development PostgreSQL. The app keeps that one declaration; SQL owns the environment decision.

Changing Postgres settings through SQL takes the database out of Railway's support scope for support tickets; the dashboard, Data tab, metrics and backups remain available.

Each service names the databases it reads in its own `env`, as `DATABASE_URL: database.env.DATABASE_URL`. Spread `resources` into the project alongside the services.

## Choose the service settings

Both service functions take a service name and Railway's `ServiceConfigInput`. Keep commands, build settings, credentials and resource limits in the application. The helpers add the settings below.

`webService` runs `pnpm migrate` before each deploy and waits up to 120 seconds for `/health` to answer. It sets `HOST` to `"0.0.0.0"`, `TRUSTED_PROXY` to `"100.64.0.0/10"` and `AUTH_CLIENT_IP_HEADER` to `"x-real-ip"`. Additional `env` or `variables` entries coexist with those defaults. Explicit entries replace defaults; Railway's `env` takes precedence over `variables`.

`deploy.drainingSeconds` is `90` for web, which is enough for open requests and then the jobs of `@shivaedev/jobs` to finish or be interrupted, and `75` for a worker, which has no requests. Railway waits no longer than the process needs to stop. Both services send the app's own traces to Railway, without Railway's automatic instrumentation; `tracing: { enabled: false }` turns that off. `workerService` adds no migration, health check or web variables.

```ts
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
			volume: volume("postgres-data"),
		});
		const web = webService("api", {
			build: { builder: "RAILPACK", buildCommand: "pnpm build" },
			start: "pnpm serve",
			preDeploy: "pnpm db:migrate",
			env: {
				AUTH_CLIENT_IP_HEADER: "x-forwarded-for",
				TRUSTED_PROXY: "10.0.0.0/8",
				PUBLIC_URL: ctx.shared.PUBLIC_URL,
				DATABASE_URL: database.env.DATABASE_URL,
			},
			deploy: {
				limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } },
			},
		});
		const worker = workerService("jobs", {
			start: "pnpm jobs",
			env: { DATABASE_URL: database.env.DATABASE_URL },
		});
		return project(ctx.projectName ?? "my-app", {
			resources: [...resources, web, worker],
		});
	}),
);
```

Override the migration through native `preDeploy`, `preDeployCommand`, `run.preDeploy` or `deploy.preDeployCommand` options. Set `preDeploy: []` to disable it. Set `deploy.drainingSeconds: 0` to disable draining. Explicit empty strings for proxy variables are preserved, so choose their values according to the application's transport trust policy.

Install the package alongside its Railway peer. Effect applications already provide the required `effect` peer.

```sh
pnpm add -D @shivaedev/deploy railway
```

These helpers construct definitions; `databaseService` also verifies the image startup metadata. The application owns Railway authentication and applies its project through Railway's tooling.
