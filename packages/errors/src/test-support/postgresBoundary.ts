import { Cause, Deferred, Effect, ErrorReporter, Layer, Predicate, Schema } from "effect";
import { Rpc, RpcGroup, RpcTest } from "effect/rpc";
import { Migrator, SqlClient } from "effect/sql";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { logRecorder, type RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { redactDiagnosticCause } from "#redactCause.ts";
import { rpcBoundary } from "#rpcBoundary.ts";
import { Conflict, InternalServerError, ServiceUnavailable } from "#taxonomy.ts";
import { recordingReporter } from "#test/errorObservations.ts";

// Each statement makes PostgreSQL quote the value it was given in its error message.
export const REFUSED_VALUES = {
	"a date in the wrong pattern": { sql: "select to_date($1, 'YYYY-MM-DD')", value: "qqqq-01-01" },
	"a number too large": { sql: "select $1::integer", value: "98765432109" },
	"an impossible date": { sql: "select $1::date", value: "2026-13-45" },
	"text read as an array": { sql: "select $1::integer[]", value: "hidden-array-value" },
	"text with a line break and quotes cast to a number": { sql: "select $1::integer", value: 'first hidden line\nsecond "hidden" line' },
} as const;

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
const { url } = testDatabase;

const notes = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table notes (id integer primary key, title text not null unique)`;
	yield* sql`insert into notes (id, title) values (1, 'Shopping'), (2, 'Errands')`;
});

const database = makePostgresTestLayer({
	...clientOptions({ url }),
	maxConnections: 3,
	migrations: { loader: Migrator.fromRecord({ "1_notes": notes }), lockTimeout: "5 seconds" },
});

const rename = {
	error: Schema.Union([Conflict, ServiceUnavailable, InternalServerError]),
	payload: { title: Schema.String },
	success: Schema.Void,
};
const Notes = RpcGroup.make(Rpc.make("RenameShopping", rename), Rpc.make("RenameShoppingOrConflict", rename));

const renameShopping = Effect.fn("NotesTest.renameShopping")(function* (title: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql.withTransaction(sql`set local lock_timeout = '50ms'`.pipe(Effect.andThen(sql`update notes set title = ${title} where id = 1`)));
});

const bounded = rpcBoundary(rename.error);
const handlers = Notes.toLayer({
	RenameShopping: ({ title }) => bounded(renameShopping(title)),
	RenameShoppingOrConflict: ({ title }) =>
		renameShopping(title).pipe(
			Effect.catchReason("SqlError", "UniqueViolation", () => Effect.fail(new Conflict({ field: "title", message: "Title is taken" }))),
			bounded,
		),
});

function warningsOf(logs: readonly RecordedLog[]) {
	return logs
		.filter(({ level }) => level === "Warn")
		.map(({ cause, message }) => ({
			failures: cause.reasons.flatMap((reason) =>
				Cause.isFailReason(reason) && Predicate.hasProperty(reason.error, "_tag") ? [String(reason.error._tag)] : [],
			),
			message: [message].flat().join(" "),
		}));
}

export const postgresBoundary = storyKit({
	around: withIsolatedDatabase,
	*create() {
		const recording = recordingReporter();
		const sql = yield* SqlClient.SqlClient;
		const logs = yield* logRecorder;
		const observed = Layer.mergeAll(ErrorReporter.layer([recording.reporter]), logs.layer);
		const client = yield* RpcTest.makeClient(Notes).pipe(Effect.provide(handlers.pipe(Layer.provide(observed))));
		const answers: unknown[] = [];
		return { answers, client, logs, reports: recording.reports, sql };
	},
	layer: database,
	name: "RPC boundary on PostgreSQL",
	runIf: testDatabase,
	stages: ["rows"],
	verbs: ({ answers, client, logs, reports, sql }, story) => {
		function call(request: Effect.Effect<void, unknown>) {
			return request.pipe(
				Effect.match({ onFailure: (rejection) => rejection, onSuccess: () => "renamed" }),
				Effect.andThen((answer) => Effect.sync(() => answers.push(answer))),
				Effect.asVoid,
			);
		}
		return {
			answer: () =>
				Effect.sync(() => {
					const answer = answers.at(-1);
					return Schema.is(rename.error)(answer) ? Schema.encodeSync(rename.error)(answer) : answer;
				}),
			diagnosedFailure: (statement: keyof typeof REFUSED_VALUES) => {
				story.tell(`PostgreSQL refuses ${statement}, and the failure is redacted for diagnostics`);
				return sql
					.unsafe(REFUSED_VALUES[statement].sql, [REFUSED_VALUES[statement].value])
					.pipe(Effect.matchCause({ onFailure: (cause) => Cause.pretty(redactDiagnosticCause(cause)), onSuccess: () => "no failure" }));
			},
			loggedWarnings: () => Effect.sync(() => warningsOf(logs.logs)),
			recordedReports: () => Effect.sync(() => [...reports]),
			renameShopping: (title: string) => {
				story.tell(`the client renames Shopping to ${title}`);
				return call(client.RenameShopping({ title }));
			},
			renameShoppingOrConflict: (title: string) => {
				story.tell(`the client renames Shopping to ${title} through the RPC that declares a taken title as Conflict`);
				return call(client.RenameShoppingOrConflict({ title }));
			},
		};
	},
});

export function shoppingLockedElsewhere() {
	return postgresBoundary.trait("rows", "another connection holds the row lock on Shopping in an open transaction", ({ sql }) =>
		Effect.gen(function* () {
			const held = yield* Deferred.make<void>();
			yield* Effect.forkScoped(
				sql.withTransaction(
					sql`select id from notes where id = 1 for update`.pipe(Effect.andThen(Deferred.succeed(held, undefined)), Effect.andThen(Effect.never)),
				),
			);
			yield* Deferred.await(held);
		}),
	);
}
