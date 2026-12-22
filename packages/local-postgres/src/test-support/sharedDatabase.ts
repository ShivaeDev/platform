import { randomUUID } from "node:crypto";
import { inspect } from "node:util";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, PlatformError } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { LOCAL_SERVER, localPostgres } from "#server/localPostgres.ts";
import { environmentGate } from "#test/environmentGate.ts";

const SERVER = `${LOCAL_SERVER}/postgres`;
const PASSWORD = "query-role-%+:@/password";
const setup = localPostgres({});

export const sharedContainer = await environmentGate("the shared container development-postgres", "docker", ["inspect", "development-postgres"]);

export const sharedDatabase = storyKit({
	clock: "test",
	*create() {
		const real = yield* ChildProcessSpawner.ChildProcessSpawner;
		const commandLines: unknown[] = [];
		const spawner = ChildProcessSpawner.make((command) => {
			commandLines.push(command._tag === "StandardCommand" ? command.args : command);
			return real.spawn(command);
		});
		const name = `story_${randomUUID().replaceAll("-", "")}`;
		yield* Effect.addFinalizer(() =>
			setup.sql(SERVER, `DROP DATABASE IF EXISTS "${name}"`).pipe(Effect.andThen(setup.sql(SERVER, `DROP ROLE IF EXISTS "${name}"`)), Effect.orDie),
		);
		const state: { answer?: string; failure?: Error } = {};
		return { ...state, commandLines, name, spawner };
	},
	inspect: ({ answer, failure, name }) => ({ answer, failure, name }),
	layer: NodeServices.layer,
	name: "shared PostgreSQL service",
	runIf: await environmentGate("the local PostgreSQL service and host psql", "psql", ["-X", "--dbname", SERVER, "-c", "SELECT 1"]),
	stages: ["machine"],
	verbs(engine, story) {
		function sql(url: string | URL, query: string) {
			return setup.sql(url, query).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, engine.spawner));
		}
		const database = `${LOCAL_SERVER}/${engine.name}`;
		return {
			answer: () => Effect.sync(() => engine.answer),
			databases: () => Effect.map(sql(SERVER, `SELECT datname FROM pg_database WHERE datname = '${engine.name}'`), (found) => (found ? ["app"] : [])),
			failure: () => Effect.sync(() => engine.failure?.message),
			passwordShown: () =>
				Effect.sync(() => {
					const shown = inspect([engine.failure, engine.commandLines], {
						depth: null,
						maxStringLength: null,
					});
					return [PASSWORD, encodeURIComponent(PASSWORD)].some((form) => shown.includes(form));
				}),
			prepare: Effect.fn("SharedDatabase.prepare")(function* () {
				story.tell("setup prepares the app's database");
				yield* setup.prepareDatabases([database]);
			}),
			query: Effect.fn("SharedDatabase.query")(function* (parameters: string, query: string) {
				story.tell(`a script runs ${query} at a URL with ?${parameters}`);
				engine.answer = yield* sql(`${SERVER}?${parameters}`, query);
			}),
			rows: () => sql(database, "SELECT value FROM kept"),
			runsFailingQuery: Effect.fn("SharedDatabase.runsFailingQuery")(function* () {
				story.tell("a script signs in with its own password and divides by zero");
				yield* sql(SERVER, `CREATE ROLE "${engine.name}" LOGIN PASSWORD '${PASSWORD}'`);
				const url = new URL(SERVER);
				url.username = engine.name;
				url.password = encodeURIComponent(PASSWORD);
				engine.commandLines.length = 0;
				engine.failure = yield* Effect.flip(sql(url, "SELECT 1 / 0"));
			}),
			saves: (row: string) => sql(database, `CREATE TABLE kept (value text NOT NULL); INSERT INTO kept VALUES ('${row}')`),
		};
	},
});

export const psqlNotInstalled = sharedDatabase.trait("machine", "psql is not installed, and the shared service runs in a container", (engine) => {
	const { spawner } = engine;
	engine.spawner = ChildProcessSpawner.make((command) =>
		command._tag === "StandardCommand" && command.command === "psql"
			? Effect.fail(PlatformError.systemError({ _tag: "NotFound", method: "spawn", module: "ChildProcess", pathOrDescriptor: "psql" }))
			: spawner.spawn(command),
	);
});
