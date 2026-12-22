import { Data, Deferred, Effect, Layer, SchemaIssue } from "effect";
import type { Path, Submitter } from "#shape.ts";
import { Names, type Order, type TypedOrder } from "#test/order/Order.ts";

export class SaveFailed extends Data.TaggedError("SaveFailed")<{ readonly message: string }> {}

type Field = keyof TypedOrder;

export interface Refusal {
	readonly message: string;
	readonly place: (order: TypedOrder) => Field | Path<Field> | undefined;
}

interface Hold {
	readonly answered: Deferred.Deferred<void>;
	readonly arrived: Deferred.Deferred<void>;
	readonly release: Deferred.Deferred<void>;
}

export function hold(): Hold {
	return { answered: Deferred.makeUnsafe(), arrived: Deferred.makeUnsafe(), release: Deferred.makeUnsafe() };
}

interface Server {
	failure: string | undefined;
	readonly givenUp: string[];
	held: Hold | undefined;
	readonly inUse: Set<string>;
	readonly refusals: Refusal[];
	readonly slowNames: Map<string, Hold>;
	readonly stored: (typeof Order.Type)[];
	readonly taken: Set<string>;
}

export function orderServer() {
	const server: Server = {
		failure: undefined,
		givenUp: [],
		held: undefined,
		inUse: new Set(),
		refusals: [],
		slowNames: new Map(),
		stored: [],
		taken: new Set(),
	};
	function uses(name: string) {
		return Effect.acquireRelease(
			Effect.sync(() => server.inUse.add(name)),
			() => Effect.sync(() => server.inUse.delete(name)),
		);
	}
	function read(typed: string) {
		const slow = server.slowNames.get(typed);
		const answer = Effect.suspend(() =>
			server.taken.has(typed) ? Effect.fail(new SchemaIssue.InvalidValue({ message: `${typed} is taken` })) : Effect.succeed(typed.trim()),
		);
		// The answer of a real service arrives although nobody waits for it any more.
		return slow === undefined
			? answer
			: Deferred.succeed(slow.arrived, undefined).pipe(
					Effect.andThen(Deferred.await(slow.release)),
					Effect.andThen(answer),
					Effect.ensuring(Deferred.succeed(slow.answered, undefined)),
					Effect.uninterruptible,
				);
	}
	return {
		names: Layer.effect(Names, Effect.as(uses("connection"), { read })),
		save: (order: typeof Order.Type, submitter: Submitter<Field>, typed: TypedOrder) =>
			Effect.gen(function* () {
				yield* uses("save");
				const held = server.held;
				if (held !== undefined) {
					server.held = undefined;
					yield* Deferred.succeed(held.arrived, undefined);
					yield* Deferred.await(held.release);
				}
				for (const refusal of server.refusals) {
					const place = refusal.place(typed);
					if (place !== undefined) {
						return yield* submitter.fail(place, refusal.message);
					}
				}
				if (server.failure !== undefined) {
					return yield* new SaveFailed({ message: server.failure });
				}
				server.stored.push(order);
				return { ...typed, name: order.name };
			}).pipe(Effect.onInterrupt(() => Effect.sync(() => server.givenUp.push(order.name)))),
		server,
	};
}
