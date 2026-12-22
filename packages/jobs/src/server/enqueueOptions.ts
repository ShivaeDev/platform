import type { QueueDefinition } from "#server/definition.ts";
import type { RetryOptions } from "#server/queueOptions.ts";

export interface EnqueueOptions extends RetryOptions {
	readonly id?: string;
	readonly singletonKey?: string;
	readonly startAfter?: number | string | Date;
}

export type QueueEnqueueOptions<TQueue extends QueueDefinition> = Omit<EnqueueOptions, "id" | "singletonKey"> &
	(TQueue["id"] extends undefined ? Pick<EnqueueOptions, "id"> : { readonly id?: never }) &
	(TQueue["key"] extends undefined ? Pick<EnqueueOptions, "singletonKey"> : { readonly singletonKey?: never });

export interface ScheduleOptions extends EnqueueOptions {
	readonly key?: string;
	readonly tz?: string;
}
