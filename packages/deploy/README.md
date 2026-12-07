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
		const web = webService("web", { start: "pnpm start" }, database);
		const worker = workerService("worker", { start: "pnpm worker" }, database);
		return project(ctx.projectName ?? "my-app", { resources: [...resources, web, worker] });
	}),
);
```

`defineRailway` runs the Effect config when Railway evaluates it and provides Effect's fetch `HttpClient`. `databaseService` returns an Effect that reads the image startup metadata from the registry through the `@shivaedev/http` read client. It fails with `PostgresImageRefused` from `railway/PostgresImageRefused.ts` if the startup chain changed or a registry request fails, including one that has not answered after thirty seconds. It yields `database`, which web and worker services reference, and `resources`, which holds the database and its volume for the project.

## Choose the database settings

`databaseService` checks the Postgres image startup metadata before yielding its definition. It takes a name, required `limits.cpu` and `limits.memoryBytes`, optional `limits.diskBytes`, Railway's native `region`, a native `volume(...)` definition and optional `pageCacheTrim`. Limits become `deploy.limitOverride.containers`. The returned `database` remains editable for other Railway settings.

`resources` declares the database and a standalone volume, the same shape `railway config pull` writes, with no attachment or mount on the service. For a project that already has the volume, copy its name and config from the pulled file:

```ts
volume("postgres-volume", { alerts, allowOnlineResize, region, sizeMB });
```

### Backups and image updates

Railway stores [volume backup schedules](https://docs.railway.com/volumes/backups) and image auto-update windows outside the IaC config. Declare the desired settings in your app's TypeScript module, then run the package CLI with Node to check them through Railway's GraphQL API. The command reads backup kinds from `volumeInstanceBackupScheduleList` and auto-update settings from `environment.config.services[serviceId].source.autoUpdates`. Missing auto-update read-back is reported as unknown.

The command checks that daily, weekly and monthly backups are present and that minor-version auto-updates use the declared windows. Railway owns backup cron and retention: the command displays those values as information and never changes them. Check mode only reads. Pass `--apply` to set the declared backup kinds and auto-update windows; matching settings are left alone.

```ts
export const postgresSchedules = {
	backupKinds: ["DAILY", "WEEKLY", "MONTHLY"],
	autoUpdates: {
		type: "minor",
		schedule: Array.from({ length: 7 }, (_, day) => ({ day, startHour: 0, endHour: 24 })),
	},
};
```

The command sends each GraphQL call through the `RailwayGraphql` service in `railway/Graphql.ts`. A GraphQL error, an HTTP failure or a call Railway has not answered after thirty seconds fails with `RailwayGraphqlError`. When Railway refuses with an HTTP status and GraphQL errors in the body, the message names the status and Railway's own messages, such as `Railway GraphQL failed: HTTP 400: Volume instance not found`. `checkPostgresSchedules` and `applyPostgresSchedules` in `railway/postgresSchedules.ts` are Effects that need `RailwayGraphql.layer({ token })` and an `HttpClient`.

Set `RAILWAY_TOKEN` (or `RAILWAY_API_TOKEN`), `RAILWAY_ENVIRONMENT_ID`, `RAILWAY_SERVICE_ID` and `RAILWAY_POSTGRES_VOLUME_INSTANCE_ID`, then run the command from the app root. `--config` selects the TypeScript module exporting `postgresSchedules`; it defaults to `.railway/postgres-schedules.ts`.

```sh
node node_modules/@shivaedev/deploy/dist/cli.js
node node_modules/@shivaedev/deploy/dist/cli.js --apply
```

### Page-cache trimming and startup

Railway bills container `memory.current`, which includes the Linux file cache. A table scan can leave hundreds of megabytes of clean cached file pages even when Postgres is idle. With small `shared_buffers`, this cache also serves normal queries, so trimming it on every check would discard useful pages.

The start command launches a background loop that checks `/sys/fs/cgroup/memory.current` every 30 seconds. When usage exceeds 262,144,000 bytes (250 MiB), or 900 seconds have passed since the last trim, it runs `find "$PGDATA" -type f -exec dd iflag=nocache count=0 status=none if={} \;`. Each invocation asks Linux to discard clean cached pages for that file with `posix_fadvise(DONTNEED)`; dirty pages remain. The first check also trims when the system epoch is already beyond the fallback interval.

Override `pageCacheTrim.thresholdBytes`, `pageCacheTrim.checkIntervalSeconds` or `pageCacheTrim.fallbackIntervalSeconds`. The loop runs in the background while the shell immediately executes Railway's own startup chain:

```sh
/usr/bin/tini -g -- /usr/local/bin/wrapper.sh postgres -p 5432 -c "listen_addresses=*"
```

A Railway start command replaces the image ENTRYPOINT. Before returning the database definition, the helper reads the public GHCR manifest and each Linux image config, then checks ENTRYPOINT and CMD against this chain. A changed chain or registry failure stops plan/apply with an error. Keep registry access available from the machine that evaluates the IaC file. Railway's automatic image updates run independently of that evaluation; run plan again to check an updated image before the next IaC apply.

This custom start command is incompatible with Railway PITR and HA. Use the scheduled volume backups instead. When migrating a service that already uses PITR or HA, disable those features in Railway before applying this command and remove the old PITR option, archive settings and pgBackRest setup from application configuration.

Applications declare their Postgres server settings once through server’s `postgresSettings`. SQL applies them at startup only with Railway’s deployed-replica variable `RAILWAY_REPLICA_ID` ([Railway variables](https://docs.railway.com/reference/variables)). `railway run` service variables alone do not qualify. Destination port 55432 is always excluded, even with all Railway variables present, to protect shared development PostgreSQL. App hosts and deploy helpers keep one declaration; SQL owns the environment decision.

Changing Postgres settings through SQL takes the database out of Railway's support scope for support tickets; the dashboard, Data tab, metrics and backups remain available.

Pass the database as the optional third argument to `webService` and `workerService` to supply its native `DATABASE_URL` reference. Explicit `variables.DATABASE_URL` or `env.DATABASE_URL` overrides that reference, including an empty string; `env` wins over `variables`. Spread `resources` into the project alongside the services. Existing two-argument calls still work without a database.

## Choose the service settings

Both service functions take a service name and Railway's `ServiceConfigInput`. Keep commands, build settings, credentials and resource limits in the application. Alongside optional database wiring, the helpers add the settings below.

`webService` defaults `deploy.preDeployCommand` to `["pnpm migrate"]`, `env.TRUSTED_PROXY` to `"100.64.0.0/10"` and `env.AUTH_CLIENT_IP_HEADER` to `"x-real-ip"`. Additional `env` or `variables` entries coexist with those defaults. Explicit entries replace defaults; Railway's `env` takes precedence over `variables`.

`workerService` defaults `deploy.drainingSeconds` to `75`. Other deploy settings coexist with that default. It adds no web migration or proxy variables. `webService` sets no draining time, so a web service that runs jobs in its own process sets `deploy.drainingSeconds` beyond its jobs `stop` timeout, as a worker does.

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
		const web = webService(
			"api",
			{
				build: { builder: "RAILPACK", buildCommand: "pnpm build" },
				start: "pnpm serve",
				preDeploy: "pnpm db:migrate",
				env: {
					AUTH_CLIENT_IP_HEADER: "x-forwarded-for",
					TRUSTED_PROXY: "10.0.0.0/8",
					PUBLIC_URL: ctx.shared.PUBLIC_URL,
				},
				deploy: {
					limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } },
				},
			},
			database,
		);
		const worker = workerService(
			"jobs",
			{
				start: "pnpm jobs",
				deploy: { drainingSeconds: 120 },
			},
			database,
		);
		return project(ctx.projectName ?? "my-app", {
			resources: [...resources, web, worker],
		});
	}),
);
```

Override the migration through native `preDeploy`, `preDeployCommand`, `run.preDeploy` or `deploy.preDeployCommand` options. Set `preDeploy: []` to disable it. Set `deploy.drainingSeconds: 0` to disable worker draining. Explicit empty strings for proxy variables are preserved, so choose their values according to the application's transport trust policy.

Install the package alongside its Railway peer. Effect applications already provide the required `effect` peer.

```sh
pnpm add -D @shivaedev/deploy railway
```

These helpers construct definitions; `databaseService` also verifies the image startup metadata. The application owns Railway authentication and applies its project through Railway's tooling. Run the deploy package CLI with Node to check or apply the API-managed backup kinds and auto-update windows.
