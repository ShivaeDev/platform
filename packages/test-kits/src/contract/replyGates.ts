import { Array, Deferred, Effect, Stream, SubscriptionRef } from "effect";
import { type ActiveClient, activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { type HeldWork, waitsOnlyForHeld } from "#contract/waitsOnlyForHeld.ts";

interface HeldReply extends HeldWork {
	readonly operation: string;
	readonly resume: Effect.Effect<void>;
}

// Knows which call each reply answers, and keeps the replies to a named call until the story lets them through.
export const replyGates = Effect.gen(function* () {
	const gates = new Map<string, Deferred.Deferred<void>>();
	const operations = new Map<string, string>();
	const replies = yield* SubscriptionRef.make<readonly HeldReply[]>([]);
	return {
		activity: (client: ActiveClient) => {
			const activity = clientActivity(client);
			const signal = activityScreenSignal(activity);
			const current = Effect.gen(function* () {
				const shown = yield* signal.current;
				return shown.pending && waitsOnlyForHeld(yield* activity.current, yield* SubscriptionRef.get(replies)) ? { ...shown, pending: false } : shown;
			});
			return Object.assign(
				Stream.mapEffect(Stream.merge(signal, SubscriptionRef.changes(replies)), () => current),
				{ current },
			);
		},
		answers: {
			changes: SubscriptionRef.changes(replies),
			held: Effect.map(SubscriptionRef.get(replies), (held) => held.filter(({ streamed }) => !streamed).length),
		},
		asked: (call: string, operation: string) => {
			operations.set(call, operation);
		},
		holds: (operation: string) =>
			Effect.sync(() => {
				const arrived = Deferred.makeUnsafe<void>();
				gates.set(operation, arrived);
				const delivers = Effect.gen(function* () {
					gates.delete(operation);
					const waiting = yield* SubscriptionRef.get(replies);
					yield* SubscriptionRef.set(
						replies,
						waiting.filter((reply) => reply.operation !== operation),
					);
					yield* Effect.forEach(
						waiting.filter((reply) => reply.operation === operation),
						(reply) => reply.resume,
						{ discard: true },
					);
				});
				return { arrives: Deferred.await(arrived), delivers };
			}),
		keeps: Effect.fnUntraced(function* (call: string, reply: Omit<HeldReply, "operation">) {
			const operation = operations.get(call);
			const arrived = operation === undefined ? undefined : gates.get(operation);
			if (operation === undefined || arrived === undefined) {
				return false;
			}
			yield* SubscriptionRef.update(replies, Array.append({ ...reply, operation }));
			yield* Deferred.succeed(arrived, undefined);
			return true;
		}),
	};
});
