import { Cause, Effect, Option, Predicate } from "effect";
import type { QueueDefinition } from "#server/definition.ts";
import { deadLetterQueueName } from "#server/health.ts";
import type { Job } from "#server/job.ts";
import type { DatabaseEngine, StoryPayload } from "#test/postgres/databaseEngine.ts";
import { admin, anyRuntime, errorOf, labelOf, runningIn } from "#test/postgres/engine.ts";
import { annotationsOf, messageOf, runtimeOf, timelineLines } from "#test/postgres/runtimeLogs.ts";
import { deadLetterSources, idOf, lookup } from "#test/postgres/verbs.ts";
import { spanTree } from "#test/spanTree.ts";

function summary(engine: DatabaseEngine, job: Job<unknown>) {
	return {
		data: job.data,
		error: errorOf(job.output),
		expireInSeconds: job.expireInSeconds,
		job: labelOf(engine, job.id),
		retryBackoff: job.retryBackoff,
		retryCount: job.retryCount,
		retryDelay: job.retryDelay,
		retryLimit: job.retryLimit,
		singletonKey: job.singletonKey,
		startAfter: job.startAfter,
		state: job.state,
	};
}

function relabelled(engine: DatabaseEngine, value: unknown): unknown {
	return typeof value === "string" ? labelOf(engine, value) : value;
}

function loggedFailure(cause: Cause.Cause<unknown>): unknown {
	if (cause.reasons.length === 0) {
		return "none";
	}
	const failure = Cause.squash(cause);
	if (!Predicate.isObject(failure)) {
		return failure;
	}
	return { ...Object.fromEntries(Object.entries(failure)), ...(Predicate.isError(failure) ? { message: failure.message } : {}) };
}

export function readouts(engine: DatabaseEngine) {
	return {
		applicationLoggedJob: (as: string) =>
			Effect.sync(() => {
				const { id, queue } = idOf(engine, as);
				return engine.timeline.some(({ line }) => line === `${queue.name} ran ${id}`);
			}),
		attemptCounts: (queue: Pick<QueueDefinition, "name">) =>
			Effect.sync(() => {
				const counts: Record<string, number> = {};
				for (const id of engine.work.attemptsOf(queue.name)) {
					const label = labelOf(engine, id);
					counts[label] = (counts[label] ?? 0) + 1;
				}
				return counts;
			}),
		attempts: (queue: Pick<QueueDefinition, "name">) => Effect.sync(() => engine.work.attemptsOf(queue.name).map((id) => labelOf(engine, id))),
		deadLettered: (queue: Pick<QueueDefinition, "name">) => deadLetterSources(engine, queue.name),
		deadLetterSourceOutput: (as: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				const { id, queue } = idOf(engine, as);
				const name = deadLetterQueueName(queue.name);
				const copies = yield* Effect.promise(() => client.findJobs(name));
				const copy = copies.find(({ sourceId }) => sourceId === id);
				if (copy === undefined) {
					return "missing";
				}
				const detail = yield* anyRuntime(engine).jobs.getJob({ ...queue, name }, copy.id);
				return Option.isSome(detail) ? detail.value.sourceOutput : "missing";
			}),
		drained: (runtime: string, queue: Pick<QueueDefinition, "name" | "workerOptions">) =>
			Effect.sync(() => {
				const ids = new Set(engine.work.attemptsOf(queue.name));
				const last = Math.max(...engine.work.finished.filter(({ id }) => ids.has(id)).map(({ at }) => at));
				const seconds = (last - runningIn(engine, runtime).startedAt) / 1000;
				const poll = queue.workerOptions.pollingIntervalSeconds ?? 2;
				return seconds < poll ? "before the worker's next poll" : `${seconds} seconds after startup, past the ${poll} second poll`;
			}),
		handled: (queue: Pick<QueueDefinition, "name">) => Effect.sync(() => engine.work.handled(queue.name)),
		interruptions: (queue: Pick<QueueDefinition, "name">) =>
			Effect.sync(() =>
				engine.work.interrupted.flatMap(({ at, id }) => {
					const attempt = engine.work.started.findLast((started) => started.id === id && started.queue === queue.name);
					return attempt === undefined
						? []
						: [`${labelOf(engine, id)} ${at >= attempt.deadline ? "at or after its deadline" : "before its deadline"}`];
				}),
			),
		job: (as: string) => Effect.map(lookup(engine, as), (job) => (Option.isSome(job) ? summary(engine, job.value) : "missing")),
		jobId: (as: string) => Effect.sync(() => idOf(engine, as).id),
		jobOutput: (as: string) => Effect.map(lookup(engine, as), (job) => (Option.isSome(job) ? job.value.output : "missing")),
		logContext: (line: string) =>
			Effect.sync(() => {
				const entry = engine.logs.logs.find((log) => messageOf(log) === line);
				if (entry === undefined) {
					return "not logged";
				}
				const span = engine.trace.spans.find(({ spanId }) => spanId === entry.spanId);
				return { annotations: annotationsOf(entry), span: span === undefined ? "no recorded span" : `the ${span.name} span` };
			}),
		logged: (runtime?: string) =>
			Effect.sync(() =>
				engine.logs.logs
					.filter((log) => runtime === undefined || runtimeOf(log) === runtime)
					.map((log) => ({ level: log.level, message: messageOf(log) })),
			),
		loggedClientErrors: () =>
			Effect.sync(() =>
				engine.logs.logs
					.map(messageOf)
					.flatMap((message) =>
						typeof message === "object" && message !== null && Reflect.get(message, "event") === "pg_boss_error"
							? [Reflect.get(message, "message")]
							: [],
					),
			),
		mostRunningAtOnce: (queue: Pick<QueueDefinition, "name">) => Effect.sync(() => engine.work.peaks.get(queue.name) ?? 0),
		overlappingAttempts: () => Effect.sync(() => engine.work.overlaps.map((id) => labelOf(engine, id))),
		recordedJobLog: (as: string) =>
			Effect.sync(() => {
				const { id } = idOf(engine, as);
				return engine.logs.logs
					.filter((log) => log.annotations["job.id"] === id || JSON.stringify(messageOf(log)).includes(id))
					.map((log) => ({
						annotations: Object.fromEntries(Object.entries(annotationsOf(log)).map(([key, value]) => [key, relabelled(engine, value)])),
						failure: loggedFailure(log.cause),
						level: log.level,
						message: messageOf(log),
					}));
			}),
		remainingBudgets: (queue: Pick<QueueDefinition, "name">) =>
			Effect.sync(() => engine.work.started.filter((attempt) => attempt.queue === queue.name).map(({ budget }) => budget)),
		secondsUntilFirstAttempt: (as: string) =>
			Effect.sync(() => {
				const { id } = idOf(engine, as);
				const first = engine.work.started.find((attempt) => attempt.id === id);
				const enqueuedAt = engine.enqueuedAt.get(as);
				return first === undefined || enqueuedAt === undefined ? "never started" : (first.at - enqueuedAt) / 1000;
			}),
		seenBeforeCommit: () => Effect.sync(() => engine.seenBeforeCommit),
		spans: () =>
			Effect.sync(() =>
				spanTree(engine.trace.spans).map((span) => ({
					...span,
					attributes: Object.fromEntries(Object.entries(span.attributes).map(([key, value]) => [key, relabelled(engine, value)])),
				})),
			),
		storedJobCount: (queue: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				return (yield* Effect.promise(() => client.findJobs(queue))).length;
			}),
		storedJobs: (queue: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				return (yield* Effect.promise(() => client.findJobs(queue))).map((job) => summary(engine, job));
			}),
		storedOutput: (as: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				const { id, queue } = idOf(engine, as);
				const job = yield* Effect.promise(() => client.getJobById(queue.name, id));
				return job === null ? "missing" : job.output;
			}),
		storedPayloads: <const TPayload extends StoryPayload>(queue: QueueDefinition<string, TPayload>) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				const stored = yield* Effect.promise(() => client.findJobs(queue.name));
				const jobs = anyRuntime(engine).jobs;
				return yield* Effect.forEach(stored, (job) =>
					Effect.map(
						jobs.getJob(queue, job.id),
						Option.map(({ data }) => data),
					),
				);
			}),
		storedQueue: (name: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				return (yield* Effect.promise(() => client.getQueue(name))) ?? "missing";
			}),
		storedSchedules: (name: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				return (yield* Effect.promise(() => client.getSchedules(name))).map(({ cron, name: scheduled, options, timezone }) => ({
					cron,
					name: scheduled,
					options,
					timezone,
				}));
			}),
		storedStateCounts: (queue: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				const counts: Record<string, number> = {};
				for (const { state } of yield* Effect.promise(() => client.findJobs(queue))) {
					counts[state] = (counts[state] ?? 0) + 1;
				}
				return counts;
			}),
		storedStates: (queue: string) =>
			Effect.gen(function* () {
				const client = yield* admin(engine);
				const stored = yield* Effect.promise(() => client.findJobs(queue));
				const states: Record<string, string> = Object.fromEntries(stored.map((job) => [labelOf(engine, job.id), job.state]));
				return states;
			}),
		timeline: (runtime: string) =>
			Effect.sync(() => {
				const queues = runningIn(engine, runtime).queues;
				const finishedHere = new Set(
					engine.work.finished
						.filter(({ id }) => engine.work.started.some((attempt) => attempt.id === id && queues.includes(attempt.queue)))
						.map(({ id }) => `${labelOf(engine, id)} finished`),
				);
				return timelineLines(engine).filter((line) => line.startsWith(`${runtime}: `) || finishedHere.has(line));
			}),
		wakes: (runtime: string) => Effect.sync(() => [...(engine.wakes.get(runtime) ?? [])].sort((left, right) => left.localeCompare(right))),
		workingQueues: (runtime: string) =>
			Effect.sync(() =>
				[...new Set((runningIn(engine, runtime).client.getWipData?.() ?? []).map((worker) => worker.name))].sort((left, right) =>
					left.localeCompare(right),
				),
			),
	};
}
