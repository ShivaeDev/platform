import { inspect } from "node:util";
import { Cause, Duration, Effect, Exit, Option } from "effect";
import { decodeJob, decodeJobs } from "#server/decodeJobs.ts";
import { deadLetterQueueName, type JobPage, type JobPageOptions } from "#server/health.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import { asks, type Engine, idOf, labelOf, latestRuntime, type NamedQueue, reader } from "#test/engine.ts";
import { spanTree } from "#test/spanTree.ts";

type Listing = "active" | "failed" | "dead-lettered";
type Row = Readonly<Record<string, unknown>>;

function relabelled(engine: Engine, fields: object): Row {
	return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, labelOf(engine, value)]));
}

function shown(value: unknown): unknown {
	if (Option.isOption(value)) {
		return Option.getOrElse(value, () => "nothing");
	}
	return Duration.isDuration(value) ? Duration.format(value) : value;
}

// A job as a story reads it: under the name that the story gave it, and a dead letter under the name of the job it copies.
function row(engine: Engine, { id, sourceId, ...job }: { readonly id: string; readonly sourceId?: unknown }): Row {
	const source = shown(sourceId);
	const fields = Object.fromEntries(Object.entries(job).map(([key, value]) => [key, shown(value)]));
	return { ...fields, job: typeof source === "string" ? `copy of ${labelOf(engine, source)}` : labelOf(engine, id) };
}

function pageOf(listing: Listing, queue: NamedQueue, options: JobPageOptions) {
	return PgBossInspection.use((inspection): Effect.Effect<JobPage<{ readonly id: string }>, unknown> => {
		if (listing === "active") {
			return inspection.activeJobs(queue, options);
		}
		return listing === "failed"
			? Effect.flatMap(inspection.failedJobs(queue, options), decodeJobs(queue))
			: Effect.flatMap(inspection.deadLetteredJobs(queue, options), decodeJobs(queue));
	});
}

export function readouts(engine: Engine) {
	const { attempts, logs, trace } = engine;
	function page(name: string, listing: Listing, queue: NamedQueue, options: JobPageOptions) {
		return Effect.map(asks(engine, name, pageOf(listing, queue, options)), ({ jobs, next }) => ({
			jobs: jobs.map((job) => row(engine, job)),
			next: Option.getOrUndefined(next),
		}));
	}
	const stored = Effect.fnUntraced(function* (queue: string) {
		const client = yield* reader(engine);
		const jobs = yield* Effect.promise(() => client.findJobs(queue));
		return jobs.map((job) => row(engine, job)).sort((left, right) => String(left.job).localeCompare(String(right.job), "en", { numeric: true }));
	});
	const details = Effect.fnUntraced(function* (queue: NamedQueue, id: string) {
		const read = PgBossInspection.use((inspection) => Effect.flatMap(inspection.getJob(queue, id), decodeJob(queue)));
		const job = yield* asks(engine, latestRuntime(engine), read);
		return Option.match(job, { onNone: () => "missing", onSome: (found) => row(engine, found) });
	});
	function loggedLines(from: Iterable<string>) {
		return [...from]
			.flatMap((name) => logs.get(name)?.logs ?? [])
			.map(({ annotations, cause, level, message, spanId }) => ({
				annotations: relabelled(engine, annotations),
				failure: cause.reasons.length === 0 ? "none" : Cause.squash(cause),
				level,
				message,
				span: trace.spans.find((span) => span.spanId === spanId)?.name,
			}));
	}
	return {
		attemptCounts: ({ name }: Pick<NamedQueue, "name">) =>
			Effect.sync(() => {
				const taken = attempts.filter(({ queue }) => queue === name).map(({ id }) => String(labelOf(engine, id)));
				return Object.fromEntries([...new Set(taken)].map((job) => [job, taken.filter((other) => other === job).length]));
			}),
		attempts: ({ name }: Pick<NamedQueue, "name">) =>
			Effect.sync(() => attempts.filter(({ queue }) => queue === name).map(({ id }) => labelOf(engine, id))),
		clients: () => Effect.sync(() => engine.clients),
		deadLetter: Effect.fnUntraced(function* (as: string) {
			const client = yield* reader(engine);
			const { id, queue } = idOf(engine, as);
			const name = deadLetterQueueName(queue.name);
			const copies = yield* Effect.promise(() => client.findJobs(name));
			return yield* details({ name, schema: queue.schema }, copies.find(({ sourceId }) => sourceId === id)?.id ?? id);
		}),
		deadLettered: ({ name }: Pick<NamedQueue, "name">) => Effect.map(stored(deadLetterQueueName(name)), (copies) => copies.map(({ job }) => job)),
		handled: ({ name }: Pick<NamedQueue, "name">) =>
			Effect.sync(() =>
				attempts.flatMap(({ ended, queue }) =>
					queue === name && ended !== undefined ? [Exit.match(ended.exit, { onFailure: Cause.squash, onSuccess: (value): unknown => value })] : [],
				),
			),
		interruptions: ({ name }: Pick<NamedQueue, "name">) =>
			Effect.sync(() =>
				attempts.flatMap(({ deadline, ended, id, queue }) =>
					queue === name && ended !== undefined && Exit.hasInterrupts(ended.exit)
						? [`${labelOf(engine, id)} ${ended.at >= deadline ? "at or after its deadline" : "before its deadline"}`]
						: [],
				),
			),
		job: (as: string) => Effect.suspend(() => details(idOf(engine, as).queue, idOf(engine, as).id)),
		jobId: (as: string) => Effect.sync(() => idOf(engine, as).id),
		jobLogs: (as: string) => Effect.sync(() => loggedLines(logs.keys()).filter(({ annotations }) => annotations["job.id"] === as)),
		listed: (name: string, listing: Listing, queue: NamedQueue) => Effect.map(page(name, listing, queue, { limit: 100 }), ({ jobs }) => jobs),
		logged: (name: string) => Effect.sync(() => loggedLines([name])),
		// Prints a line with everything it carries, so a secret in its annotations or inside its failure counts as well.
		loggedWith: (secrets: readonly string[]) =>
			Effect.sync(() =>
				[...logs.values()]
					.flatMap((recorder) => recorder.logs)
					.map((log) => inspect(log, { depth: Number.POSITIVE_INFINITY }))
					.filter((line) => secrets.some((secret) => line.includes(secret))),
			),
		overlappingAttempts: () => Effect.sync(() => attempts.filter(({ overlaps }) => overlaps).map(({ id }) => labelOf(engine, id))),
		page,
		pages: Effect.fnUntraced(function* (name: string, listing: Listing, queue: NamedQueue, from: JobPageOptions) {
			const pages: unknown[][] = [];
			let options: JobPageOptions | undefined = from;
			while (options !== undefined) {
				const { jobs, next }: Effect.Success<ReturnType<typeof page>> = yield* page(name, listing, queue, options);
				pages.push(jobs.map(({ job }) => job));
				options = next === undefined ? undefined : { ...from, cursor: next };
			}
			return pages;
		}),
		retryCounts: ({ name }: Pick<NamedQueue, "name">) =>
			Effect.sync(() => attempts.filter(({ queue }) => queue === name).map(({ retryCount }) => retryCount)),
		spans: () => Effect.sync(() => spanTree(trace.spans).map((span) => ({ ...span, attributes: relabelled(engine, span.attributes) }))),
		stored,
		storedQueue: (name: string) => Effect.flatMap(engine.admin, (client) => Effect.promise(async () => (await client.getQueue(name)) ?? "missing")),
		storedSchedules: (name: string) => Effect.flatMap(engine.admin, (client) => Effect.promise(() => client.getSchedules(name))),
		workingQueues: (name: string) =>
			Effect.sync(() =>
				engine.runtimes
					.get(name)
					?.client.getWipData()
					.map((worker) => worker.name)
					.sort(),
			),
	};
}
