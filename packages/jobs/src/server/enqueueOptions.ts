export interface EnqueueOptions {
	readonly id?: string;
	readonly startAfter?: number | string | Date;
}

// A queue that builds its ids from the payload takes none from the caller.
export type QueueEnqueueOptions<TIdParts> = Pick<EnqueueOptions, "startAfter"> &
	(TIdParts extends undefined ? Pick<EnqueueOptions, "id"> : { readonly id?: never });
