import { DateTime, Duration, Effect, Option, type Redacted, type Schema } from "effect";
import { decodeJobs } from "#server/decodeJobs.ts";
import type { ActiveJob, DeadLetteredJob, JobPage, ListedJob } from "#server/health.ts";
import type { DatabaseEngine, StoryPayload } from "#test/postgres/databaseEngine.ts";
import { errorOf, labelOf, provided, runningIn } from "#test/postgres/engine.ts";
import { withPayload } from "#test/postgres/verbs.ts";

type Listing = "failed" | "dead-lettered";
type Listed<TData = unknown> = ListedJob<TData> | DeadLetteredJob<TData>;
interface ListedQueue {
	readonly name: string;
	readonly schema: StoryPayload | typeof Schema.Null;
}

function nameOf(engine: DatabaseEngine, job: Listed): string {
	return "sourceId" in job ? `copy of ${labelOf(engine, Option.getOrUndefined(job.sourceId))}` : labelOf(engine, job.id);
}

function times(job: Listed): string {
	const stamps = [job.createdOn, ...Option.toArray(job.startedOn), ...Option.toArray(job.completedOn)];
	const utc = stamps.every((stamp) => DateTime.isDateTime(stamp) && DateTime.isUtc(stamp));
	const ordered = stamps.every((stamp, index) => index === 0 || DateTime.toEpochMillis(stamp) >= DateTime.toEpochMillis(stamps[index - 1] ?? stamp));
	return `${stamps.length} UTC times${utc ? "" : " (not all UTC)"}${ordered ? " in order" : " out of order"}`;
}

function row(engine: DatabaseEngine, job: Listed) {
	return {
		attempt: job.attempt,
		data: job.data,
		error: errorOf(job.output),
		job: nameOf(engine, job),
		queue: job.queue,
		retryCount: job.retryCount,
		retryLimit: job.retryLimit,
		state: job.state,
		times: times(job),
		...("sourceId" in job
			? { source: labelOf(engine, Option.getOrUndefined(job.sourceId)), sourceError: errorOf(job.sourceOutput), sourceQueue: job.sourceQueue }
			: {}),
	};
}

function running(engine: DatabaseEngine, job: ActiveJob) {
	return {
		attempt: job.attempt,
		deadline: `${Duration.format(DateTime.distance(job.startedOn, job.deadline))} after its start`,
		job: labelOf(engine, job.id),
		queue: job.queue,
		timeLeft: Duration.format(job.timeLeft),
	};
}

export function listingVerbs(engine: DatabaseEngine, tell: (line: string) => void) {
	let cursor: Option.Option<string> = Option.none();
	let last: { readonly name: string; readonly listing: Listing; readonly queue: ListedQueue; readonly limit: number } | undefined;
	function page(name: string, listing: Listing, queue: ListedQueue, limit: number, from: Option.Option<string>) {
		return Effect.suspend(() => {
			const inspection = runningIn(engine, name).inspection;
			const options = { limit, ...(Option.isSome(from) ? { cursor: from.value } : {}) };
			const stored: Effect.Effect<JobPage<Listed<Redacted.Redacted<unknown>>>, unknown> = listing === "failed"
				? inspection.failedJobs(queue, options)
				: inspection.deadLetteredJobs(queue, options);
			const read = Effect.flatMap(stored, decodeJobs(queue));
			return provided(
				engine,
				name,
				Effect.map(read, ({ jobs, next }) => ({ jobs: jobs.map(withPayload), next })),
			);
		});
	}
	const remaining = Effect.gen(function* () {
		if (last === undefined) {
			return yield* Effect.die(new Error("No page was read yet"));
		}
		const pages: string[][] = [];
		while (Option.isSome(cursor)) {
			const next = yield* page(last.name, last.listing, last.queue, last.limit, cursor);
			pages.push(next.jobs.map((job) => nameOf(engine, job)));
			cursor = next.next;
		}
		return pages;
	});
	return {
		activeListed: (name: string, queue: ListedQueue) =>
			Effect.suspend(() => provided(engine, name, runningIn(engine, name).inspection.activeJobs(queue, { limit: 100 }))).pipe(
				Effect.map(({ jobs, next }) => ({
					jobs: jobs.map((job) => running(engine, job)),
					next: Option.isSome(next) ? "another page" : "no further page",
				})),
			),
		activePages: (name: string, queue: ListedQueue, limit: number) =>
			Effect.gen(function* () {
				tell(`${name} pages through the active ${queue.name} jobs, ${limit} at a time`);
				const pages: string[][] = [];
				let from: Option.Option<string> = Option.none();
				do {
					const options = { limit, ...(Option.isSome(from) ? { cursor: from.value } : {}) };
					const read = yield* provided(engine, name, runningIn(engine, name).inspection.activeJobs(queue, options));
					pages.push(read.jobs.map((job) => labelOf(engine, job.id)));
					from = read.next;
				} while (Option.isSome(from));
				return pages;
			}),
		firstPage: (name: string, listing: Listing, queue: ListedQueue, limit: number) => {
			tell(`${name} reads the first page of ${limit} ${listing} ${queue.name} jobs`);
			return Effect.map(page(name, listing, queue, limit, Option.none()), (first) => {
				cursor = first.next;
				last = { limit, listing, name, queue };
				return first.jobs.map((job) => nameOf(engine, job));
			});
		},
		listed: (name: string, listing: Listing, queue: ListedQueue) =>
			Effect.map(page(name, listing, queue, 100, Option.none()), ({ jobs, next }) => ({
				jobs: jobs.map((job) => row(engine, job)),
				next: Option.isSome(next) ? "another page" : "no further page",
			})),
		listedNames: (name: string, listing: Listing, queue: ListedQueue) =>
			Effect.map(page(name, listing, queue, 100, Option.none()), ({ jobs }) => jobs.map((job) => nameOf(engine, job))),
		listedOutputs: (name: string, listing: Listing, queue: ListedQueue) =>
			Effect.map(page(name, listing, queue, 100, Option.none()), ({ jobs }) => jobs.map((job) => job.output)),
		listedSourceOutputs: (name: string, queue: ListedQueue) =>
			Effect.map(page(name, "dead-lettered", queue, 100, Option.none()), ({ jobs }) =>
				jobs.map((job) => ("sourceOutput" in job ? job.sourceOutput : "no source")),
			),
		remainingPages: () => {
			tell("the remaining pages are read from the first page's cursor");
			return remaining;
		},
	};
}
