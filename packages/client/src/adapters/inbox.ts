import { Effect, Queue, Stream } from "effect";
import { Subscription } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";

const inboxes = new Map<string, (message: unknown) => void>();
const owners = new WeakMap<object, { readonly at: string | undefined; readonly me: string }>();
const early = new Map<string, unknown[]>();

// Remembers which part draws with this `h`, so an answer finds the part when the control that asked for it has gone. Its inbox
// opens a moment after the first drawing, and what comes before that waits in `early`. A server draws and never opens one.
export function drawsWith(h: object, me: string, at?: string) {
	owners.set(h, { at, me });
	if (typeof document !== "undefined" && !inboxes.has(me) && !early.has(me)) {
		early.set(me, []);
	}
}

interface Inbox {
	readonly at: string | undefined;
	readonly tells: (message: unknown) => boolean;
}

export function inboxOf(h: object): Inbox | undefined {
	const owner = owners.get(h);
	return (
		owner && {
			at: owner.at,
			tells: (message) => {
				const waiting = early.get(owner.me);
				const hears = inboxes.get(owner.me) ?? (waiting && ((first: unknown) => waiting.push(first)));
				hears?.(message);
				return hears !== undefined;
			},
		}
	);
}

export function inbox<M>(me: string): Subscription.Subscription<M> {
	return Subscription.make("inbox", me, (owner) =>
		Stream.callback<M>((queue) => {
			function hears(message: unknown) {
				Queue.offerUnsafe(queue, trusted<M>(message));
			}
			inboxes.set(owner, hears);
			early.get(owner)?.forEach(hears);
			early.delete(owner);
			// A part that is replaced and keeps its model keeps its name, and may be there before the old one has gone.
			return Effect.addFinalizer(() => Effect.sync(() => inboxes.get(owner) === hears && inboxes.delete(owner)));
		}),
	);
}
