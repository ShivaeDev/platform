import * as PgClient from "@effect/sql-pg/PgClient";
import { Cause, Context, Effect, Exit, Layer, Option, Predicate } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Migrator, SqlClient } from "effect/sql";
import { BeforeCommit, ChangeObserver } from "@shivaedev/sql/transact.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appHost } from "#appDatabase.ts";
import { host } from "#test/command-changes/host.ts";
import { viewerFixture } from "#test/command-changes/viewerFixture.ts";
import { completePublication } from "#test/completePublication.ts";

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
const postgres = makePostgresTestLayer({
	fixtures: Effect.flatMap(
		SqlClient.SqlClient,
		(sql) => sql`create table command_notes (id integer generated always as identity primary key, title text not null)`,
	),
	migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});

// One hint may carry keys and tokens together or apart, so each is told as its own word in the order a stream handles them.
function hintWords(hint: Effect.Success<Effect.Success<ReturnType<typeof host>>["next"]>): readonly string[] {
	const tokens = hint.synced === undefined ? [] : [`synced ${hint.synced.join(", ")}`];
	if (hint._tag === "Resync") {
		return ["resync", ...tokens];
	}
	return hint.keys.length === 0 ? tokens : ["changed", ...tokens];
}

export const commandChanges = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const database = yield* PostgresTestDatabase;
		const writer = yield* PgClient.make({ maxConnections: 4, url: database.url });
		const reader = yield* PgClient.make({ maxConnections: 4, url: database.url });
		const channel = `commands_${crypto.randomUUID().replaceAll("-", "")}`;
		const state: { attempts: Array<readonly { title: string }[]>; broadcastFails: boolean; failures: number; hookDies: boolean } = {
			attempts: [],
			broadcastFails: false,
			failures: 0,
			hookDies: false,
		};
		const local = yield* host(writer, channel, state, "local-tab");
		const remote = yield* host(reader, channel, { broadcastFails: false }, "remote-tab");
		const notify = Context.get(local.services, BeforeCommit);
		const services = Context.add(local.services, BeforeCommit, (keys) =>
			Effect.gen(function* () {
				state.attempts.push(yield* reader<{ title: string }>`select title from command_notes order by id`);
				if (state.hookDies) {
					return yield* Effect.die(new Error("before-commit hook defect"));
				}
				if (state.failures !== 0) {
					state.failures -= 1;
					yield* writer`select 1 / 0`;
				}
				yield* notify(keys);
			}),
		);
		const logs = yield* logRecorder;
		const fixture = viewerFixture();
		const publications: Array<readonly unknown[]> = [];
		const observer = yield* ChangeObserver;
		const observed = Context.add(services, ChangeObserver, (event) =>
			Effect.gen(function* () {
				if (event._tag === "Published") {
					publications.push(event.changes);
				}
				yield* observer(event);
			}),
		);
		const application = yield* Layer.build(
			appHost({
				config: { port: 0 },
				group: fixture.api,
				handlers: fixture.application,
				services: Layer.succeedContext(observed),
				sessions: fixture.sessions,
			}).pipe(Layer.provide(logs.layer)),
		);
		const server = Context.get(application, HttpServer.HttpServer);
		if (!NetAddress.isInetAddress(server.address)) {
			return yield* Effect.die("Expected a TCP server");
		}
		const address = `http://127.0.0.1:${server.address.port}/rpc`;
		function protocol(caller?: string) {
			return RpcClient.layerProtocolHttp({
				transformClient: (http) => (caller === undefined ? http : HttpClient.mapRequest(http, HttpClientRequest.setHeader("authorization", caller))),
				url: address,
			}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
		}
		const client = yield* RpcClient.make(fixture.api).pipe(Effect.provide(protocol()));
		const alice = yield* RpcClient.make(fixture.api).pipe(Effect.provide(protocol("alice")));
		return { alice, client, local, logs, publications, remote, services: observed, state, viewers: fixture.viewers };
	},
	inspect: (engine) => ({ publicationAttempts: engine.state.attempts, publications: engine.publications, viewers: engine.viewers }),
	layer: postgres,
	name: "command changes",
	runIf: testDatabase,
	stages: ["publication"],
	verbs: (engine, story) => ({
		errorMessages: () =>
			Effect.sync(() =>
				engine.logs.logs.filter((log) => log.level === "Error").map(({ message }) => String(Array.isArray(message) ? message[0] : message)),
			),
		hintsThrough: (location: "local" | "remote", id: number) =>
			Effect.gen(function* () {
				const words: string[] = [];
				let confirmed = false;
				while (!confirmed) {
					const hint = yield* engine[location].next;
					words.push(...hintWords(hint));
					confirmed = hint.synced?.includes(id) === true;
				}
				return words;
			}),
		initialHint: (location: "local" | "remote") => Effect.succeed(engine[location].initial),
		invalidationViewers: () => Effect.sync(() => engine.viewers),
		nextHint: (location: "local" | "remote") => engine[location].next,
		publicationSaw: () => Effect.sync(() => engine.state.attempts),
		publishedChanges: () => Effect.sync(() => engine.publications),
		read: () => engine.client["notes.list"](undefined),
		reject: () =>
			engine.client["notes.reject"]({ title: "Rejected note" }).pipe(
				Effect.as("saved"),
				Effect.catchTag("Conflict", (error) => Effect.succeed(error.message)),
			),
		save: (title: string) => {
			story.tell(`save the note "${title}" through the command`);
			const retries = engine.state.failures < 0 ? 2 : Math.min(engine.state.failures, 2);
			return completePublication(engine.client["notes.save"]({ title }), retries, story.tell);
		},
		saveAnnounced: () => engine.client["notes.announce"]({ title: "Announced note" }),
		saveAnnouncedAnswer: () => {
			story.tell("save a note through a command that announces its key inside its own transaction");
			return engine.client["notes.announce"]({ title: "Announced note" }).pipe(
				Effect.exit,
				Effect.map((exit) => {
					if (Exit.isSuccess(exit)) {
						return "saved";
					}
					if (Cause.hasDies(exit.cause)) {
						return "defect";
					}
					return Cause.findErrorOption(exit.cause).pipe(
						Option.match({
							onNone: () => "interrupted",
							onSome: (error) => (Predicate.isTagged(error, "InternalServerError") ? "internal server error" : "declared failure"),
						}),
					);
				}),
			);
		},
		saveAs: (auth: "required" | "optional" | "user" | "accounts", caller: "alice" | "anonymous" = "alice") => {
			story.tell(`${caller} saves a note through the ${auth}-auth command with a pre-resolved session`);
			return engine[caller === "alice" ? "alice" : "client"][`${auth}.save`]({ title: "Alice's note" });
		},
		saveNaming: (title: string, tab: "local-tab" | "remote-tab", id: number) => {
			story.tell(`save the note "${title}" through a command that names sync token ${id} of the ${tab}`);
			return engine.client["notes.save"]({ title }, { headers: { "x-shivaedev-sync": `${tab}:${id}` } });
		},
	}),
});

export function publicationFails(times: number | "always") {
	return commandChanges.trait(
		"publication",
		`declared-key publication fails ${times === "always" ? "on every attempt" : `${times} times`} in PostgreSQL`,
		(engine) => {
			engine.state.failures = times === "always" ? -1 : times;
		},
	);
}

export const broadcastFails = commandChanges.trait(
	"publication",
	"PostgreSQL also rejects the Resync broadcast while both listeners remain healthy",
	(engine) => {
		engine.state.broadcastFails = true;
	},
);

export const beforeCommitDies = commandChanges.trait("publication", "the change hook dies before the command's transaction commits", (engine) => {
	engine.state.hookDies = true;
});
