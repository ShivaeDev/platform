import { Effect, Stream } from "effect";
import type { Headers } from "effect/http";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as AtomRpc from "effect/reactivity/AtomRpc";
import type { Rpc } from "effect/rpc";
import { changesClient } from "#adapters/erasedClient.ts";
import { aggregateLiveStatus } from "#aggregateLiveStatus.ts";
import { automaticQuery } from "#automaticQuery.ts";
import type { ActivityTracker } from "#clientActivities.ts";
import { connectionReopened } from "#connectionReadiness.ts";
import { type LiveStatus, live } from "#live.ts";
import { queryDelivery } from "#queryDelivery.ts";
import { makeQuerySignals, recordQuerySignals } from "#querySignals.ts";
import { followReflection, type StreamAnchor } from "#reflectedStream.ts";
import { resumeSignal } from "#resume.ts";
import { socketIdentity } from "#rpcClient.ts";
import type { QueryReference } from "#serverMetadata.ts";

export const LiveConnection = Symbol.for("@shivaedev/contract/LiveConnection");
export interface LiveBound {
	readonly [LiveConnection]: {
		readonly connection: Atom.Atom<unknown>;
		readonly identity?: Atom.Writable<string | undefined>;
		readonly status: Atom.Atom<LiveStatus<unknown>>;
	};
}

export function automaticLive(operations: AtomRpc.AtomRpcClient<unknown, string, Rpc.Any>, activity: ActivityTracker, name: string) {
	const service = changesClient(operations);
	const statuses = Atom.make<ReadonlyMap<object, LiveStatus<unknown>>>(new Map());
	const status = Atom.map(statuses, (current) => aggregateLiveStatus([...current.values()]));
	const signal = resumeSignal(service.runtime);
	const connection = Atom.make((get) => {
		get.mount(service.runtime);
		return get(status);
	}).pipe(Atom.setIdleTTL(0));
	function query<A>(
		reference: QueryReference,
		equivalent: (left: A, right: A) => boolean,
		decode: (value: unknown) => A,
		headers: Headers.Input | undefined,
	) {
		const ready = Atom.make(false);
		const signals = makeQuerySignals();
		const delivery = queryDelivery(decode, signals);
		const source = delivery.atom;
		const anchors = new WeakMap<object, StreamAnchor>();
		function anchor(registry: object) {
			const existing = anchors.get(registry);
			if (existing !== undefined) {
				return existing;
			}
			const made: StreamAnchor = { armedAt: undefined, mounted: false, reflection: undefined };
			anchors.set(registry, made);
			return made;
		}
		const subscription = live(service.runtime, {
			reopened: service.use(connectionReopened),
			resume: signal,
			stream: Stream.unwrap(
				service.use((client) =>
					Effect.flatMap(AtomRegistry.AtomRegistry, (registry) =>
						Effect.map(followReflection(client, anchor(registry)), (reflected) => {
							const opened = client(`${name}.$changes`, { queries: [reference] }, { headers: reflected.headers(headers) });
							return delivery.stream(reflected.lifetime(opened), reflected.follower);
						}),
					),
				),
			),
		});
		const result = automaticQuery<A, unknown>({
			anchor,
			clientStatuses: activity.statuses,
			equivalent,
			ready,
			signals,
			source,
			statuses,
			subscription,
			subscriptionVersion: delivery.updates,
		});
		recordQuerySignals(result, signals, subscription.status);
		return result;
	}
	return { query, subscription: { connection, identity: socketIdentity, status } };
}
