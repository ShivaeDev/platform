import { Effect, Layer, Option, Redacted, Tracer } from "effect";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { linkedWorkerSpans, makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { connect } from "#test/action-trace/connect.ts";
import { Jobs, migrations, Work } from "#test/action-trace/feature.ts";
import { openHost } from "#test/action-trace/openHost.ts";
import { Action, Create, Editor } from "#test/action-trace/view.tsx";
import { Screen } from "#test/Screen.ts";
import { settleScreen } from "#test/settleScreen.ts";

function recordingTracer() {
	const spans: Tracer.Span[] = [];
	const listeners = new Set<() => void>();
	class RecordingSpan extends Tracer.NativeSpan {
		override end(endTime: bigint, exit: Parameters<Tracer.NativeSpan["end"]>[1]) {
			super.end(endTime, exit);
			for (const listener of listeners) {
				listener();
			}
		}
	}
	const tracer = Tracer.make({
		span: (options) => {
			const span = new RecordingSpan(options);
			spans.push(span);
			return span;
		},
	});
	function ended(name: string) {
		return spans.filter((span) => span.name === name && span.status._tag === "Ended");
	}
	function until(done: () => boolean) {
		return Effect.callback<void>((resume) => {
			function check() {
				if (done()) {
					listeners.delete(check);
					resume(Effect.void);
				}
			}
			listeners.add(check);
			check();
			return Effect.sync(() => listeners.delete(check));
		});
	}
	return { ended, spans, tracer, until };
}

interface Writer {
	readonly ended: ReturnType<typeof recordingTracer>["ended"];
	readonly headers: readonly string[];
	readonly screen: Screen;
	readonly until: ReturnType<typeof recordingTracer>["until"];
}

function writeButton(engine: Writer) {
	const view = engine.screen.roots[0];
	if (!view) {
		throw new Error("Missing action screen");
	}
	return view.container;
}

function settleWrite(engine: Writer) {
	const container = writeButton(engine);
	return settleScreen(container, () => container.querySelector("button")?.disabled !== false, engine.screen.tell);
}

function clickWrite(engine: Writer) {
	const writes = engine.headers.length + 2;
	return engine.screen
		.driver(writeButton(engine))
		.click({ name: "Write", role: "button" })
		.pipe(
			Effect.andThen(settleWrite(engine)),
			Effect.andThen(engine.until(() => engine.ended("write").filter(({ kind }) => kind === "server").length >= writes)),
		);
}

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
const { url } = testDatabase;

export const actions = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const recording = recordingTracer();
		const host = yield* openHost(recording.tracer);
		return { ...host, ...recording, client: connect(host.url), screen: new Screen(() => undefined) };
	},
	inspect: ({ headers, spans }) => ({ headers, spans: spans.map(({ name, traceId }) => ({ name, traceId })) }),
	layer: makePostgresTestLayer({ migrations, url: Redacted.make(url ?? "postgresql://disabled") }),
	name: "action traces over HTTP and PostgreSQL",
	runIf: testDatabase,
	stages: ["screen"],
	verbs: (engine, story) => {
		engine.screen.tell = story.tell;
		function traceName(traceId: string) {
			const clicks = [...new Set(engine.headers.map((header) => header.split("-")[1]))];
			const index = clicks.indexOf(traceId);
			return index === -1 ? "another trace" : `trace ${index + 1}`;
		}
		function inTrace(trace: string, name: string, kind?: Tracer.SpanKind) {
			return engine.ended(name).filter((span) => traceName(span.traceId) === trace && (kind === undefined || span.kind === kind));
		}
		return {
			click: () => clickWrite(engine),
			rpcTraces: () =>
				Effect.sync(() =>
					engine.headers.map((header) =>
						/^00-[a-f0-9]{32}-[a-f0-9]{16}-01$/u.test(header) ? traceName(header.split("-")[1] ?? "") : `malformed ${header}`,
					),
				),
			traceSpans: (trace: string) =>
				Effect.sync(() => ({
					enqueues: inTrace(trace, "Action.enqueue").length,
					"SQL queries": inTrace(trace, "postgres").length,
					"server RPCs": inTrace(trace, "write", "server").length,
					"server RPCs with a request id and a parent": inTrace(trace, "write", "server").filter(
						(span) => /^[a-f0-9]{32}$/u.test(String(span.attributes.get("request.id"))) && Option.isSome(span.parent),
					).length,
				})),
			workerAttempts: () =>
				Effect.forEach(engine.ended("Action.enqueue"), (sender, index) =>
					Effect.map(linkedWorkerSpans(sender, engine.spans), (workers) => ({
						enqueue: index + 1,
						trace: traceName(sender.traceId),
						workers: workers.map((worker) => traceName(worker.traceId)),
					})),
				),
			workerRuns: () =>
				Effect.gen(function* () {
					story.tell("a separate worker consumes the durable jobs");
					const database = yield* PostgresTestDatabase;
					const testing = makePgBossTesting();
					yield* Layer.build(
						Jobs.layer({ jobs: [Work.handle(() => Effect.void)] })
							.pipe(Layer.provide(pgBossLayer({ connectionString: database.url })))
							.pipe(Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)))
							.pipe(Layer.provide(Layer.succeed(Tracer.Tracer, engine.tracer))),
					);
					yield* testing.waitForIdle;
				}),
		};
	},
});

type Mode = "action" | "create" | "editor";

function* open(engine: Writer & { readonly client: ReturnType<typeof connect> }, mode: Mode) {
	const View = { action: Action, create: Create, editor: Editor }[mode];
	yield* engine.screen.open(<View client={engine.client} />);
	yield* settleWrite(engine);
}

export function writeScreen(mode: Mode) {
	return actions.trait("screen", `a ${mode} screen whose Write makes two RPCs that insert and enqueue`, (engine) => open(engine, mode));
}

export function writeClicked(mode: Mode) {
	return actions.trait("screen", `Write on the ${mode} screen was clicked once`, function* (engine) {
		yield* open(engine, mode);
		yield* clickWrite(engine);
	});
}
