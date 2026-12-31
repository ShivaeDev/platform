import { Schema } from "effect";
import type { QueueDisplay } from "@shivaedev/jobs/display.ts";
import type { JobsQueue } from "#jobs/schemas.ts";

export type JobsEntry = (JobsQueue | { readonly name: string; readonly schema?: never }) & QueueDisplay;

export const RegisteredQueue = Schema.Struct({
	name: Schema.String,
	schedule: Schema.Boolean,
	subject: Schema.optionalKey(Schema.Array(Schema.Struct({ field: Schema.String, label: Schema.String }))),
});
export type RegisteredQueue = typeof RegisteredQueue.Type;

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
	const { name, subject } = entry;
	return { name, schedule: !("schema" in entry), ...(subject === undefined ? {} : { subject }) };
}
