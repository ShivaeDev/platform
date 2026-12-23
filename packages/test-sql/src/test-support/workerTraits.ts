import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import * as PgClient from "@effect/sql-pg/PgClient";
import { Clock, Context, Deferred, Effect, Exit, Fiber, Redacted, Scope } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { PostgresTestDatabase } from "#server/database.ts";
import { databaseId } from "#server/databaseOwner.ts";
import { observeUntil } from "#server/observeUntil.ts";
import { currentDatabase } from "#test/postgres.ts";
import { roleOf, storyRole } from "#test/storyRole.ts";
import { databasesOf, diskSettings, startWorker, type WorkerEngine, worker } from "#test/worker.ts";

const ownRole = Effect.fnUntraced(function* (engine: WorkerEngine, limit?: number) {
	const url = yield* storyRole(limit).pipe(Effect.provideService(Scope.Scope, engine.roleScope));
	engine.options = { ...engine.options, url };
});

function urlWith({ options }: WorkerEngine, change: (url: URL) => void) {
	const url = new URL(Redacted.value(options.url));
	change(url);
	return Redacted.make(url.toString());
}

const databaseOfExitedProcess = Effect.fnUntraced(function* (engine: WorkerEngine, host: string) {
	const admin = engine.admin;
	const pid = yield* commandOutput(process.execPath, ["--eval", "process.stdout.write(String(process.pid))"]).pipe(
		Effect.provide(NodeServices.layer),
	);
	const name = `effect_test_${host}_${pid}_${yield* databaseId}`;
	yield* admin`create database ${admin(name)}`;
	yield* Effect.addFinalizer(() => Effect.orDie(admin`drop database if exists ${admin(name)} with (force)`));
	return name;
});

export const roleOfItsOwn = worker.trait("configuration", "the worker connects as a role that owns only its own databases", (engine) =>
	ownRole(engine),
);

export const noFreeConnection = worker.trait("configuration", "another client holds the only connection of the worker's role", function* (engine) {
	yield* ownRole(engine, 1);
	yield* PgClient.makeClient({ url: engine.options.url }).pipe(Effect.provideService(Scope.Scope, engine.roleScope));
});

export const databaseMissing = worker.trait("configuration", "nobody has created the test database yet", (engine) =>
	Effect.sync(() => {
		engine.options = { ...engine.options, url: urlWith(engine, (url) => Object.assign(url, { pathname: "/notes_test" })) };
	}),
);

export const serverStopped = worker.trait("configuration", "no PostgreSQL server runs", (engine) =>
	Effect.sync(() => {
		engine.options = { ...engine.options, url: urlWith(engine, (url) => Object.assign(url, { port: "1" })) };
	}),
);

export const onGithubActions = worker.trait("configuration", "the worker runs in a GitHub Actions job", (engine) => {
	engine.environment = { "GITHUB_ACTIONS": "true" };
});

// Other spec files of the same run turn these settings off at any time, so the trait sets them again until it sees them.
export const serverWaitsForDisk = worker.trait("configuration", "the server makes every write wait for the disk", (engine) =>
	observeUntil(
		Effect.gen(function* () {
			const admin = engine.admin;
			yield* admin`alter system set fsync = on`;
			yield* admin`alter system set full_page_writes = on`;
			yield* admin`alter system set synchronous_commit = on`;
			yield* admin`select pg_reload_conf()`;
			return yield* diskSettings(engine);
		}),
		(settings) => settings.every((setting) => setting.endsWith("=on")),
		"the server to wait for the disk",
		{ stableReads: 1 },
	),
);

export const failingFixtures = worker.trait("configuration", 'the fixtures fail with "no such customer"', (engine) => {
	engine.options = {
		...engine.options,
		fixtures: Effect.gen(function* () {
			engine.seenByFixtures = yield* databasesOf(engine);
			return yield* Effect.fail("no such customer");
		}),
	};
});

export const workerStarted = worker.trait("worker", "the worker has started", startWorker);

export const cloneOpen = worker.trait("clone", "a story has opened a clone", function* (engine) {
	if (engine.services === undefined) {
		return yield* Effect.die(new Error("Start the worker first"));
	}
	const { isolated } = Context.get(engine.services, PostgresTestDatabase);
	const clone = yield* isolated.pipe(Effect.provideContext(engine.services), Effect.provideService(Scope.Scope, engine.cloneScope));
	engine.clone = yield* currentDatabase.pipe(Effect.provideContext(clone));
});

export const exitedWorker = worker.trait("others", "a worker on this host exited and left a database", function* (engine) {
	engine.exitedWorkersDatabase = yield* databaseOfExitedProcess(engine, engine.host);
});

export const workerOnAnotherHost = worker.trait("others", "a worker on another host has a database", function* (engine) {
	engine.otherHostsDatabase = yield* databaseOfExitedProcess(engine, "00000000");
});

export const dropBlocked = worker.trait("drops", "another session holds a lock that the drop of the clone waits for", function* (engine) {
	const admin = engine.admin;
	const held = yield* Deferred.make<void>();
	const release = yield* Deferred.make<void>();
	const holder = yield* admin
		.withTransaction(
			Effect.gen(function* () {
				yield* admin`comment on database ${admin(engine.clone)} is 'in use'`;
				yield* Deferred.succeed(held, undefined);
				yield* Deferred.await(release);
			}),
		)
		.pipe(Effect.orDie, Effect.forkScoped);
	yield* Effect.addFinalizer(() => Effect.andThen(Deferred.succeed(release, undefined), Fiber.join(holder)));
	yield* Deferred.await(held);
});

export const cloneClosed = worker.trait("drops", "the clone has just been closed", (engine) => Scope.close(engine.cloneScope, Exit.void));

export const dropRefused = worker.trait(
	"drops",
	"the clone was closed while the worker's role had no connection left for its drop",
	function* (engine) {
		const admin = engine.admin;
		const role = admin(roleOf(engine.options.url));
		yield* admin`alter role ${role} connection limit 0`;
		yield* Effect.addFinalizer(() =>
			Effect.andThen(Effect.orDie(admin`alter role ${role} connection limit -1`), engine.cleanupClock.adjust("1 minute")),
		);
		yield* Scope.close(engine.cloneScope, Exit.void);
		yield* untilTimer("100 millis").pipe(Effect.provideService(Clock.Clock, engine.cleanupClock));
	},
);
