import { Effect, Schema, Stream } from "effect";
import { memoize } from "effect/Function";
import type { Headers } from "effect/http";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as AtomRpc from "effect/reactivity/AtomRpc";
import type { Rpc } from "effect/rpc";
import { changesClient } from "#adapters/erasedClient.ts";
import { automaticQuery } from "#automaticQuery.ts";
import type { ActivityTracker } from "#clientActivities.ts";
import { connectionOf } from "#connectionOf.ts";
import { live } from "#live.ts";
import type { QueryShape } from "#operation.ts";
import { queryDelivery } from "#queryDelivery.ts";
import { followReflection, type StreamAnchor } from "#reflectedStream.ts";
import { resumeSignal } from "#resume.ts";

export function liveQueries(operations: AtomRpc.AtomRpcClient<unknown, string, Rpc.Any>, activity: ActivityTracker) {
	const service = changesClient(operations);
	const signal = resumeSignal(service.runtime);
	return (contract: string, query: QueryShape, payload: unknown, headers: Headers.Input | undefined) => {
		const delivery = queryDelivery(Schema.decodeUnknownSync(Schema.toType(query.success)));
		const anchor = memoize((_registry: object): StreamAnchor => ({ armedAt: undefined, mounted: false, reflection: undefined }));
		const subscription = live(service.runtime, {
			renewed: service.use((client) => Effect.flatMap(connectionOf(client), ({ renewed }) => renewed)),
			reopened: service.use((client) => Effect.flatMap(connectionOf(client), ({ reopened }) => reopened)),
			resume: signal,
			stream: Stream.unwrap(
				service.use((client) =>
					Effect.flatMap(AtomRegistry.AtomRegistry, (registry) =>
						Effect.map(followReflection(client, anchor(registry)), (reflected) => {
							const opened = client(`${contract}.$changes`, { queries: [{ payload, query: query.name }] }, { headers: reflected.headers(headers) });
							return delivery.stream(reflected.lifetime(opened), reflected.follower);
						}),
					),
				),
			),
		});
		const result = automaticQuery({
			anchor,
			equivalent: Schema.toEquivalence(query.success),
			source: delivery.atom,
			statuses: activity.statuses,
			subscription,
			subscriptionVersion: delivery.updates,
		});
		return { result, status: subscription.status };
	};
}
