import type { Context, Effect, Fiber, Redacted, Schema } from "effect";
import type { SqlClient } from "effect/sql";
import type { PgBoss } from "pg-boss";
import type { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import type { PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { SpanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import type { JobPayloadSchema } from "#server/definition.ts";
import type { PgBossInspection } from "#server/inspection/service.ts";
import type { PgBossService } from "#server/service.ts";
import { WatchedPgBossClock } from "#test/postgres/WatchedPgBossClock.ts";
import { type WorkLog, workLog } from "#test/workers.ts";

export interface Runtime {
	readonly client: PgBossClient;
	readonly inspection: Context.Service.Shape<typeof PgBossInspection>;
	readonly jobs: PgBossService;
	readonly queues: readonly string[];
	readonly stop: Effect.Effect<void>;
	readonly testing: PgBossTesting | undefined;
}

export interface StoryPayload extends JobPayloadSchema {
	readonly DecodingServices: never;
	readonly EncodingServices: never;
}

export interface Labelled {
	readonly id: string;
	readonly queue: { readonly name: string; readonly schema: StoryPayload | typeof Schema.Null };
}

export interface Release {
	readonly service: Context.Service.Shape<typeof WorkerRelease>;
	readonly setActive: (active: boolean) => Effect.Effect<void, unknown>;
}

export interface TimelineEvent {
	readonly line: string;
	readonly loggedBefore: number;
}

export interface DatabaseEngine {
	admin: PgBoss | undefined;
	answered: unknown;
	clientsCreated: number;
	readonly clock: WatchedPgBossClock;
	readonly inspectionWatches: Map<
		string,
		{
			readonly revision: number;
			readonly signal: { readonly revision: Effect.Effect<number>; readonly waitForChange: (after: number) => Effect.Effect<number> };
		}
	>;
	readonly jobs: Map<string, Labelled>;
	readonly labels: Map<string, string>;
	readonly logs: LogRecorder;
	readonly pgBossStops: string[];
	release: Release | undefined;
	readonly runtimes: Map<string, Runtime>;
	seenBeforeCommit: unknown;
	readonly sql: SqlClient.SqlClient;
	readonly starting: Map<string, Fiber.Fiber<void, unknown>>;
	readonly startupMessages: Map<string, string>;
	readonly startups: Map<string, string>;
	readonly stopping: Map<string, Fiber.Fiber<void>>;
	readonly timeline: TimelineEvent[];
	readonly trace: SpanRecorder;
	readonly url: Redacted.Redacted<string>;
	readonly work: WorkLog;
}

export function databaseEngine(
	url: Redacted.Redacted<string>,
	sql: SqlClient.SqlClient,
	now: number,
	trace: SpanRecorder,
	logs: LogRecorder,
): DatabaseEngine {
	const work = workLog();
	const timeline: TimelineEvent[] = [];
	const labels = new Map<string, string>();
	let finished = 0;
	work.changed.add(() => {
		for (const { id } of work.finished.slice(finished)) {
			timeline.push({ line: `${labels.get(id) ?? id} finished`, loggedBefore: logs.logs.length });
		}
		finished = work.finished.length;
	});
	return {
		admin: undefined,
		answered: "nothing asked yet",
		clientsCreated: 0,
		clock: new WatchedPgBossClock(now, work),
		inspectionWatches: new Map(),
		jobs: new Map(),
		labels,
		logs,
		pgBossStops: [],
		release: undefined,
		runtimes: new Map(),
		seenBeforeCommit: undefined,
		sql,
		starting: new Map(),
		startupMessages: new Map(),
		startups: new Map(),
		stopping: new Map(),
		timeline,
		trace,
		url,
		work,
	};
}
