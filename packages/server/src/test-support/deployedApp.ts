import { ConfigProvider, Context, type Duration, Effect, Fiber, Layer } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { storyMigration } from "@shivaedev/test-kits/host/storyMigration.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { AppDescription } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import { migratedSeed } from "#migratedSeed.ts";
import { readouts } from "#test/app-host/readouts.ts";
import { attempt, newHost, start, stop } from "#test/app-host/state.ts";
import { nobodySignedIn } from "#test/nobody.ts";
import { settingsFor } from "#test/notes-app/settingsFor.ts";
import { plainApp } from "#test/plainApp.ts";
import { postgres, testDatabase } from "#test/postgres.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

function runs(statement: string) {
	return SqlClient.SqlClient.use((sql) => sql.unsafe(statement));
}

const FIRST = { "001_notes": runs("create table notes (id integer primary key)") };
const SECOND = { "002_titles": runs("alter table notes add column title text") };
// The apps copied this statement from the rate-limit package, which had no component of its own.
const COPY = {
	"003_rate_limits": runs("create table rate_limit_windows (key text primary key, count bigint not null, expires_at double precision not null)"),
};

class Shelf extends Context.Service<Shelf, { readonly keep: (title: string) => Effect.Effect<unknown> }>()("@shivaedev/server/test/Shelf") {}

type Migrations = Parameters<typeof Migrator.fromRecord>[0];

function described(migrations: Migrations, opened: string[] = []) {
	const services = Layer.effect(
		Shelf,
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			opened.push("the app opened");
			return { keep: (title: string) => Effect.orDie(sql`insert into notes (id, title) values (1, ${title})`) };
		}),
	);
	return {
		...plainApp,
		modules: appModules([{ migrations: { loader: Migrator.fromRecord(migrations) }, name: "notes", services }]),
	} as const satisfies AppDescription;
}

const migrates = Effect.fnUntraced(function* (migrations: Migrations) {
	yield* storyMigration(described(migrations), (yield* PostgresTestDatabase).url);
});

// One release of an app on a database that its deployment has migrated, in part or not at all.
export const deployedDatabase = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const env = settingsFor(yield* PostgresTestDatabase);
		const opened: string[] = [];
		const app = described({ ...FIRST, ...SECOND }, opened);
		return {
			app,
			env,
			opened,
			web: yield* newHost(() => webHost(app, Effect.succeed({ sessions: nobodySignedIn })), env),
			worker: yield* newHost(() => workerHost(app), env),
		};
	},
	inspect: ({ opened, worker }) => ({ logs: worker.logs.logs, opened }),
	layer: postgres,
	name: "deployed database",
	runIf: testDatabase,
	stages: ["schema"],
	verbs: ({ app, env, opened, web, worker }, { tell }) => {
		let starting: Fiber.Fiber<string> | undefined;
		return {
			...readouts(worker),
			countedAttempts: () => SqlClient.SqlClient.use((sql) => sql`select key, count::int as count from rate_limit_windows`),
			migrates: (copy: "with its copy of the rate limits" | "without a copy" = "without a copy") => {
				tell(`the app migrates its database ${copy}`);
				return migrates({ ...FIRST, ...SECOND, ...(copy === "without a copy" ? {} : COPY) });
			},
			opened: () => Effect.sync(() => [...opened]),
			seeds: () => {
				tell("the demo data is made with what the app's modules bring");
				return migratedSeed(
					app,
					Shelf.use(({ keep }) => keep("Buy milk")),
				).pipe(Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env })));
			},
			timePasses: (time: Duration.Input) => {
				tell(`${time} pass`);
				return TestClock.adjust(time);
			},
			titles: () => SqlClient.SqlClient.use((sql) => sql`select title from notes`),
			webStarts: () => {
				tell("the web server starts");
				return attempt(web);
			},
			workerEnds: () => {
				tell("the worker looks again until it starts or gives up");
				const looksAgain = Effect.forever(Effect.andThen(untilTimer("1 second"), TestClock.adjust("1 second")));
				return Effect.suspend(() =>
					starting === undefined ? Effect.die("Start the worker first") : Effect.raceFirst(Fiber.join(starting), looksAgain),
				);
			},
			workerRestarts: () => {
				tell("the worker starts anew");
				return Effect.andThen(stop(worker), start(worker));
			},
			workerWaits: () => {
				tell("the worker starts and finds its database behind");
				return Effect.gen(function* () {
					starting = yield* Effect.forkScoped(attempt(worker));
					yield* worker.logs.untilLogged(({ message }) => message === "Waiting for database migrations", { name: "the worker waits" });
				});
			},
		};
	},
});

export const migratedInPart = deployedDatabase.trait("schema", "only the first of two migrations ran, and nothing of Platform's own", () =>
	Effect.andThen(FIRST["001_notes"], runs("insert into effect_sql_migrations (migration_id, name) values (1, 'notes')")),
);

export const workersOfAnOlderPlatform = deployedDatabase.trait(
	"schema",
	"every migration ran, but the table of the workers is the one that Platform 0.81 created",
	() => Effect.andThen(migrates({ ...FIRST, ...SECOND }), runs("alter table effect_sql_migrations_workers drop column began_at")),
);

export const ranItsCopy = deployedDatabase.trait(
	"schema",
	"the app once created the table of the rate limits itself, and alice used two attempts",
	() => Effect.andThen(migrates({ ...FIRST, ...SECOND, ...COPY }), runs("insert into rate_limit_windows values ('alice', 2, 4102444800000)")),
);
