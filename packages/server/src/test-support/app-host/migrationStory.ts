import type * as PgClient from "@effect/sql-pg/PgClient";
import { Cause, Duration, Effect, Exit, Option, Predicate, type Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import type { SchemaComponent } from "@shivaedev/sql/SchemaComponent.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered, causeWords, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type BootedHost, bootMigrations } from "#test/app-host/bootMigrations.ts";
import { migrationLoader } from "#test/app-host/migrationLoader.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

export interface MigrationState {
	booted?: BootedHost;
	readonly lifecycle: string[];
	readonly migrations: {
		readonly components: SchemaComponent<PgClient.PgClient>[];
		loader: ReturnType<typeof migrationLoader>;
		readonly table: string;
	};
	step: string;
	readonly table: string;
	readonly url: Redacted.Redacted;
}

const create = Effect.fnUntraced(function* () {
	const url = (yield* PostgresTestDatabase).url;
	const table = "waiting";
	const ledger = `${table}_migrations`;
	const lifecycle: string[] = [];
	const components: SchemaComponent<PgClient.PgClient>[] = [];
	const state: MigrationState = {
		lifecycle,
		migrations: { components, loader: migrationLoader(table), table: ledger },
		step: "not started",
		table,
		url,
	};
	return state;
});

function bootedOf(state: MigrationState) {
	if (state.booted === undefined) {
		throw new Error("Start the host before reading its boot");
	}
	return state.booted;
}

function migrate({ migrations }: MigrationState) {
	return migratePostgres({ ...migrations, components: [rateLimitWindows, ...migrations.components], lockTimeout: "5 seconds" });
}

function copiesRateLimits(state: MigrationState) {
	state.migrations.loader = migrationLoader(state.table, "all and the copied rate limits");
}

function failureOf(error: unknown) {
	return { error: errorWords(error), message: Predicate.hasProperty(error, "message") ? error.message : undefined };
}

export const migrationHost = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create,
	layer: postgres,
	name: "migration wait",
	runIf: testDatabase,
	stages: ["schema"],
	verbs: (state, story) => ({
		anotherProcessMigrates: () => {
			story.tell("another process applies all migrations");
			return migrate(state);
		},
		appDropsItsCopy: () => {
			story.tell("the app deletes its copy of the rate limits migration");
			return Effect.sync(() => {
				state.migrations.loader = migrationLoader(state.table);
			});
		},
		applicationLifecycle: () => Effect.sync(() => state.lifecycle),
		countedAttempts: () => Effect.flatMap(SqlClient.SqlClient, (sql) => sql`select key, count::int as count from rate_limit_windows`),
		hostEnding: () =>
			Effect.gen(function* () {
				const exit = yield* bootedOf(state).exit;
				return Exit.isSuccess(exit)
					? "ended"
					: Option.match(Cause.findErrorOption(exit.cause), { onNone: () => causeWords(exit.cause), onSome: failureOf });
			}),
		hostStarts: (options?: Parameters<typeof bootMigrations>[1]) => {
			story.tell(
				`the host starts in ${options?.mode ?? "wait"} mode${options?.release === undefined ? "" : ` expecting release ${options.release}`}`,
			);
			return Effect.gen(function* () {
				state.booted = yield* bootMigrations(state, options);
				state.step = yield* state.booted.next;
			});
		},
		lastMigrationLog: () => Effect.sync(() => bootedOf(state).migrationLogs().at(-1) ?? "no migration log"),
		migrationLogs: () => Effect.sync(() => bootedOf(state).migrationLogs()),
		pingHost: () => answered(Effect.suspend(() => bootedOf(state).ping)),
		pollingEnds: () => {
			story.tell("the host polls until it is ready or gives up");
			return Effect.gen(function* () {
				while (state.step.startsWith("sleeps ")) {
					yield* TestClock.adjust(Number(state.step.split(" ")[1]));
					state.step = yield* bootedOf(state).next;
				}
			});
		},
		timePasses: (duration: Duration.Input) => {
			story.tell(`${Duration.format(Duration.fromInputUnsafe(duration))} pass`);
			return TestClock.adjust(duration);
		},
	}),
});

export const migrated = migrationHost.trait("schema", "all migrations are applied", (state) => migrate(state));

export const initiallyMigrated = migrationHost.trait("schema", "only the initial migration is applied", (state) =>
	migratePostgres({ loader: migrationLoader(state.table, "initial"), lockTimeout: "5 seconds", table: state.migrations.table }),
);

export const copiedRateLimits = migrationHost.trait("schema", "the app has its own copy of the rate limits migration", copiesRateLimits);

export const ranCopiedRateLimits = migrationHost.trait(
	"schema",
	"the app has its own copy of the rate limits migration, which ran, and alice used two attempts",
	function* (state) {
		copiesRateLimits(state);
		yield* migratePostgres({ ...state.migrations, lockTimeout: "5 seconds" });
		yield* Effect.flatMap(SqlClient.SqlClient, (sql) => sql`insert into rate_limit_windows values ('alice', 2, 4102444800000)`);
	},
);

export const jobsSchemaMissing = migrationHost.trait("schema", "the host also needs a pg-boss schema, which is missing", (state) => {
	state.migrations.components.push(pgBossSchema({ schema: `${state.table}_jobs` }));
});

export const workersOfAnOlderPlatform = migrationHost.trait("schema", "the table of the workers is the one that Platform 0.81 created", (state) =>
	Effect.flatMap(
		SqlClient.SqlClient,
		(sql) =>
			sql`create table ${sql(`${state.migrations.table}_workers`)} (process_id text primary key, release text not null, heartbeat timestamptz not null)`,
	),
);
