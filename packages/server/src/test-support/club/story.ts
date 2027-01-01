import { layerWebSocket } from "@effect/platform-node/NodeSocket";
import { Context, Deferred, Effect, Layer, Option, Stream } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { flushHost } from "@shivaedev/test-story/server/flushHost.ts";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { finishExports } from "#test/app-host/finishExports.ts";
import { readouts } from "#test/app-host/readouts.ts";
import { AuditMember, ChargeMember, Membership, PrintCard } from "#test/club/members.ts";
import { Printer, Printing, PrintPoster } from "#test/club/printing.ts";
import { type Club, openClub, openWeb, openWorker, PRIVATE } from "#test/club/processes.ts";
import { Readings } from "#test/club/readings.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const Api = Membership.merge(Printing, Readings);
const QUEUES = { "a card": PrintCard, "a charge": ChargeMember, "an audit": AuditMember };

function client(url: string) {
	return RpcClient.make(Api, { flatten: true }).pipe(
		Effect.provide(
			RpcClient.layerProtocolHttp({
				transformClient: (http) => HttpClient.mapRequest(http, HttpClientRequest.setHeader("authorization", "alice")),
				url: `${url}/rpc`,
			}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson])),
		),
	);
}

function processesOf({ processes }: Club) {
	return Option.getOrThrow(Option.fromUndefinedOr(processes));
}

// A club with members, their readings and a printer: one database, a web server and the worker that runs its jobs.
export const clubApp = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (club: Club) {
			club.processes = yield* openClub(club);
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const club: Club = {
			env: {},
			later: { context: Context.empty(), logged: yield* Deferred.make<void>(), starts: yield* Deferred.make<void>() },
			printer: Layer.empty,
			reported: [],
		};
		return club;
	},
	inspect: ({ env, processes, reported }) => ({ env, reported, web: processes?.web.logs, worker: processes?.worker.logs }),
	layer: postgres,
	name: "club app",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (club, { tell }) => {
		function names(query: string) {
			return SqlClient.SqlClient.use((sql) => sql.unsafe<{ name: string }>(query)).pipe(Effect.map((rows) => rows.map(({ name }) => name)));
		}
		function flushed({ context }: { readonly context: Context.Context<never> }) {
			return club.collector === undefined ? Effect.void : finishExports(Effect.provideContext(flushHost, context)).pipe(Effect.orDie);
		}
		const seen = readouts({
			answers: [],
			get collector() {
				return club.collector;
			},
			logs: {
				get logs() {
					const { web, worker } = processesOf(club);
					return [...web.logs, ...worker.logs];
				},
			},
			reported: club.reported,
		});
		return {
			...seen,
			calls: <A, E>(use: (call: Effect.Success<ReturnType<typeof client>>) => Effect.Effect<A, E>) => {
				tell("alice makes a call");
				return Effect.scoped(answered(Effect.flatMap(client(processesOf(club).web.baseUrl), use)));
			},
			connectedProcesses: () =>
				names(`select distinct application_name as name from pg_stat_activity
					where datname = current_database() and pid <> pg_backend_pid() and application_name !~ '^(pgboss:.*)?$' order by name`),
			jobSchemas: () => names("select schemaname as name from pg_tables where tablename = 'job' order by name"),
			joins: (name: string, address: string) => {
				tell(`${name}, who lives at ${address}, joins the club`);
				return Effect.flatMap(client(processesOf(club).web.baseUrl), (call) => call("members.join", { address, card: `${name}'s card`, name }));
			},
			liveReadings: () => {
				tell("alice opens a page that shows her readings");
				return Effect.gen(function* () {
					const url = `${processesOf(club).web.baseUrl.replace(/^http/u, "ws")}/rpc`;
					const socket = layerWebSocket(url, { headers: { authorization: "alice" } });
					const protocol = yield* Layer.build(RpcClient.layerProtocolSocket().pipe(Layer.provide([socket, RpcSerialization.layerNdjson])));
					const call = yield* Effect.provideContext(RpcClient.make(Readings, { flatten: true }), protocol);
					return yield* call("readings.$changes", { queries: [{ payload: {}, query: "latest" }] }).pipe(
						Stream.filter((update) => update._tag === "Result"),
						Stream.runHead,
						Effect.map(Option.getOrUndefined),
					);
				}).pipe(Effect.scoped);
			},
			logsLater: () => {
				tell("the fiber and the callback that the app left behind log");
				return Deferred.succeed(club.later.starts, undefined).pipe(
					Effect.andThen(Deferred.await(club.later.logged)),
					Effect.andThen(Effect.provideContext(Effect.logInfo("a callback was called", PRIVATE), club.later.context)),
				);
			},
			prints: () => names("select text as name from prints order by text"),
			sends: (what: keyof typeof QUEUES, id: number) => {
				tell(`the web server asks the worker for ${what} of member ${id}`);
				return Effect.provideContext(QUEUES[what].enqueue({ id }), processesOf(club).web.context);
			},
			sendsPoster: (text: string) => {
				tell(`the web server asks the worker for the poster ${text}`);
				return Effect.provideContext(PrintPoster.enqueue({ text }), processesOf(club).web.context);
			},
			spans: (name?: string) => Effect.suspend(() => Effect.andThen(flushed(processesOf(club).web), seen.spans(name))),
			startsWithoutKey: (process: "web" | "worker") => {
				tell(`a ${process} starts without COLUMN_ENCRYPTION_KEY`);
				return answered(process === "web" ? openWeb(club, {}) : openWorker(club, {}));
			},
			works: () => {
				tell("the worker runs every job");
				return Effect.suspend(() => {
					const { worker } = processesOf(club);
					return Effect.ensuring(worker.jobs.runUntilIdle(), flushed(worker));
				});
			},
		};
	},
});

export const collector = clubApp.trait("configured", "a collector receives the spans of both processes as they end", function* (club) {
	club.collector = yield* otlpReceiver();
	Object.assign(club.env, { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1", "OTEL_EXPORTER_OTLP_ENDPOINT": club.collector.url });
});

export const replacedPrinter = clubApp.trait("configured", "the app replaces the printer once", (club) => {
	club.printer = Layer.succeed(Printer, (text) => `Replacement: ${text}`);
});

export function jobsIn(schema: string) {
	return clubApp.trait("configured", `the app keeps its jobs in the schema ${schema}`, (club) => {
		club.schema = schema;
	});
}

export const releasedWithoutCommit = clubApp.trait("configured", "Railway runs a release that it did not build from a commit", ({ env }) => {
	Object.assign(env, { "RAILWAY_REPLICA_ID": "replica-1" });
});
