import { Effect, Queue, Stream } from "effect";
import { Subscription } from "effect/ui";
import { trusted } from "#adapters/trusted.ts";

const inboxes = new Map<string, (message: unknown) => void>();
const owners = new WeakMap<object, string>();

// Remembers which part draws with this `h`, so an answer finds the part when the control that asked for it has gone.
export function drawsWith(h: object, me: string) {
	owners.set(h, me);
}

export function inboxOf(h: object): ((message: unknown) => void) | undefined {
	const me = owners.get(h);
	return me === undefined ? undefined : (message) => inboxes.get(me)?.(message);
}

export function inbox<M>(me: string): Subscription.Subscription<M> {
	return Subscription.make("inbox", me, (owner) =>
		Stream.callback<M>((queue) => {
			function hears(message: unknown) {
				Queue.offerUnsafe(queue, trusted<M>(message));
			}
			inboxes.set(owner, hears);
			// A part that is replaced and keeps its model keeps its name, and may be there before the old one has gone.
			return Effect.addFinalizer(() => Effect.sync(() => inboxes.get(owner) === hears && inboxes.delete(owner)));
		}),
	);
}
