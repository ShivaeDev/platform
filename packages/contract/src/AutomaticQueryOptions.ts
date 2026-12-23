import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { LiveBound, LiveConnection } from "#automaticLive.ts";
import type { LiveStatus } from "#live.ts";
import type { StreamAnchor } from "#reflectedStream.ts";

export interface AutomaticQueryOptions<A, E> {
	readonly anchor: (registry: object) => StreamAnchor;
	readonly clientStatuses: Atom.Writable<ReadonlyMap<object, LiveStatus<unknown>>>;
	readonly equivalent: (left: A, right: A) => boolean;
	readonly ready: Atom.Writable<boolean>;
	readonly source: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly statuses: Atom.Writable<ReadonlyMap<object, LiveStatus<unknown>>>;
	readonly subscription: Omit<LiveBound[typeof LiveConnection], "renewal">;
	readonly subscriptionVersion: Atom.Atom<number>;
}
