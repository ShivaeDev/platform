import type { JobWithMetadata } from "pg-boss";

// pg-boss declares both as always there, although a job that never ran has neither.
export interface Job<T = unknown> extends Omit<JobWithMetadata<T>, "output" | "startedOn"> {
	readonly output: object | null;
	readonly startedOn: Date | null;
}

export type JobState = Job["state"];
