import type { QueueDefinition } from "#server/definition.ts";

export interface EnqueueOptions {
	readonly id?: string;
	readonly startAfter?: number | string | Date;
}

export type QueueEnqueueOptions<TQueue extends QueueDefinition> = Pick<EnqueueOptions, "startAfter"> &
	(TQueue["id"] extends undefined ? Pick<EnqueueOptions, "id"> : { readonly id?: never });
