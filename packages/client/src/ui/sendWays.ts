import { Effect } from "effect";
import type { SendWay } from "#ui/Sending.ts";

const ways = new WeakMap<object, SendWay>();

// `Story.explore` recognises a state it has seen only where a command's arguments are plain data, so the functions stay out of them.
export function keepWay<TInput, A>(way: SendWay<TInput, A>): object;
export function keepWay(way: SendWay): object {
	const token = {};
	ways.set(token, way);
	return token;
}

export function wayOf(token: object): Effect.Effect<SendWay> {
	const way = ways.get(token);
	return way === undefined ? Effect.die(new Error("Make this command with `sends` from @shivaedev/client/ui/sends.ts")) : Effect.succeed(way);
}
