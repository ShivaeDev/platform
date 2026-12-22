import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Cause, Clock, type Context, Effect, Exit, Fiber, Layer, Logger, Scope } from "effect";
import { SecureRandom } from "effect/crypto";
import { TestClock } from "effect/testing";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { localTracing } from "#localTracing.ts";

// The recorder's first wait for a held store.
const FIRST_BUSY_WAIT = "10 millis";

type Recorder = "web" | "worker";

export const localTraces = storyKit({
	clock: "test",
	*create() {
		const root = mkdtempSync(join(tmpdir(), "platform-traces-"));
		yield* Effect.addFinalizer(() => Effect.sync(() => rmSync(root, { force: true, recursive: true })));
		const recorders = new Map<Recorder, { readonly context: Context.Context<never>; readonly scope: Scope.Closeable }>();
		return { logged: yield* logRecorder, path: join(root, "traces.db"), recorders };
	},
	name: "development trace store",
	stages: ["running"],
	verbs: ({ logged, path, recorders }, story) => {
		function running(recorder: Recorder) {
			const found = recorders.get(recorder);
			return found === undefined ? Effect.die(new Error(`The ${recorder} process is not running`)) : Effect.succeed(found);
		}
		return {
			loggedWarnings: () => Effect.sync(() => logged.logs.filter(({ level }) => level === "Warn").map(({ message }) => String(message))),
			recordedSpans: () => Effect.sync(() => readLocalTraces(path).spans.map((row) => row.name)),
			records: (recorder: Recorder, name: string) =>
				Effect.gen(function* () {
					story.tell(`the ${recorder} process records ${name}`);
					const { context } = yield* running(recorder);
					yield* Effect.void.pipe(Effect.withSpan(name), Effect.provide(context));
				}),
			secondPasses: () => TestClock.adjust("1 second"),
			stopsWhileStoreIsHeld: (recorder: Recorder) =>
				Effect.gen(function* () {
					story.tell(`the ${recorder} process stops and the store stays held for two seconds`);
					const { scope } = yield* running(recorder);
					const stopping = yield* Effect.forkChild(Effect.exit(Scope.close(scope, Exit.void)));
					yield* untilTimer(FIRST_BUSY_WAIT);
					const stopped = yield* passes("2 seconds", Fiber.join(stopping));
					return Exit.isSuccess(stopped) ? "stopped" : `failed: ${String(Cause.squash(stopped.cause))}`;
				}),
			viewerHoldsStore: () =>
				Effect.gen(function* () {
					story.tell("a SQLite viewer opens a transaction on the store and keeps it open");
					const viewer = new DatabaseSync(path);
					// Added after the recorders' finalizers, so the viewer lets go before they close at the story's end.
					yield* Effect.addFinalizer(() => Effect.sync(() => viewer.close()));
					viewer.exec("BEGIN IMMEDIATE");
				}),
		};
	},
});

export function runs(recorder: Recorder) {
	return localTraces.trait("running", `the ${recorder} process runs in development`, ({ logged, path, recorders }) =>
		Effect.gen(function* () {
			const scope = yield* Effect.acquireRelease(Scope.make(), (opened) => Scope.close(opened, Exit.void));
			const tracing = localTracing({ clock: yield* Clock.Clock, path }).pipe(
				Layer.provide(Logger.layer([logged.logger], { mergeWithExisting: true })),
				Layer.provide(SecureRandom.layerWebCrypto),
			);
			recorders.set(recorder, { context: yield* Layer.buildWithScope(tracing, scope), scope });
		}),
	);
}

function plainRows(db: DatabaseSync, query: string) {
	return db
		.prepare(query)
		.all()
		.map((row) => ({ ...row }));
}

export function readLocalTraces(path: string) {
	const db = new DatabaseSync(path, { readOnly: true });
	try {
		return {
			attributes: plainRows(db, "SELECT key, value FROM span_attributes ORDER BY key"),
			logs: plainRows(db, "SELECT trace_id, span_id, data FROM logs"),
			spans: plainRows(db, "SELECT name, trace_id, span_id, data FROM spans ORDER BY rowid"),
		};
	} finally {
		db.close();
	}
}
