import type { DateTime, Duration, Option } from "effect";
import type { JobFailure } from "#JobFailure.ts";
import type { JobState } from "#server/job.ts";

export interface QueueCounts {
	readonly activeCount: number;
	readonly failedCount: number;
	readonly queuedCount: number;
	readonly totalCount: number;
}

export interface QueueHealth {
	readonly activeCount: number;
	readonly deadLetteredCount: number;
	readonly failedCount: number;
	readonly name: string;
	readonly queuedCount: number;
	readonly readyCount: number;
	// A job has been ready for 15 minutes and no worker takes any from this queue.
	readonly stalled: boolean;
}

export interface JobsHealth {
	readonly activeTotal: number;
	readonly deadLetteredTotal: number;
	readonly failedTotal: number;
	readonly jobs: readonly QueueHealth[];
	readonly queuedTotal: number;
	readonly readyTotal: number;
}

export function deadLetterQueueName(queueName: string): string {
	return `${queueName}-dlq`;
}

export interface ListedJob<TData> {
	readonly attempt: number;
	readonly completedOn: Option.Option<DateTime.Utc>;
	readonly createdOn: DateTime.Utc;
	readonly data: TData;
	readonly id: string;
	readonly output: JobFailure | null;
	readonly queue: string;
	readonly retryCount: number;
	readonly retryLimit: number;
	readonly startedOn: Option.Option<DateTime.Utc>;
	readonly state: JobState;
}

export interface DeadLetteredJob<TData> extends ListedJob<TData> {
	readonly sourceId: Option.Option<string>;
	readonly sourceOutput: JobFailure | null;
	readonly sourceQueue: string;
}

export interface ActiveJob {
	readonly attempt: number;
	readonly deadline: DateTime.Utc;
	readonly id: string;
	readonly queue: string;
	readonly startedOn: DateTime.Utc;
	readonly timeLeft: Duration.Duration;
}

export interface JobPageOptions {
	readonly cursor?: string | undefined;
	readonly limit: number;
}

export interface JobPage<TJob> {
	readonly jobs: readonly TJob[];
	readonly next: Option.Option<string>;
}
