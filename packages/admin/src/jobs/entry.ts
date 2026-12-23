import { Schema } from "effect";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import type { JobsQueue } from "#jobs/schemas.ts";

export type JobsEntry = (JobsQueue | { readonly name: string; readonly schema?: never; readonly scheduleOptions?: { readonly key?: string } }) &
	QueueDisplay;

export interface RegisteredQueue extends QueueDisplay {
	readonly schedule: boolean;
}

export type JobsPayload<TEntry extends JobsEntry> = [TEntry] extends [never]
	? typeof Schema.Never
	: TEntry extends JobsQueue
		? TEntry["schema"]
		: typeof Schema.Null;

export function jobsQueue<TEntry extends JobsEntry>(entry: TEntry): { readonly name: string; readonly schema: JobsPayload<TEntry> };
export function jobsQueue(entry: JobsEntry) {
	return { name: entry.name, schema: "schema" in entry ? entry.schema : Schema.Null };
}

export function registeredQueue(entry: JobsEntry): RegisteredQueue {
	const { label, name, subject } = entry;
	return { name, schedule: !("schema" in entry), ...(label === undefined ? {} : { label }), ...(subject === undefined ? {} : { subject }) };
}
