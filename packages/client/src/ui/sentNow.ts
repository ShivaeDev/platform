import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { CommandSignal } from "@shivaedev/contract/commandSignal.ts";
import type { OnItsWay } from "#ui/Sending.ts";

export const sentNow = Atom.keepAlive(Atom.make<readonly OnItsWay[]>([]));

export function forgetSent(registry: AtomRegistry) {
	registry.set(sentNow, []);
}

interface Pages {
	// The queries may show what a command did after its person has signed out.
	readonly isClosed: () => boolean;
	readonly registry: AtomRegistry;
}

// A command is on its way until it is over and the queries show what each of its steps did, so what stepped aside for it does not come back for
// a moment. Where it fails, what came of its earlier steps does not hold that back.
export function onItsWay<A, E, R>(
	{ isClosed, registry }: Pages,
	sent: OnItsWay,
	run: (alsoSends: (next: OnItsWay) => void) => Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R> {
	return Effect.suspend(() => {
		const entries: OnItsWay[] = [];
		function adds(each: OnItsWay) {
			const entry = { ...each };
			entries.push(entry);
			registry.set(sentNow, [...registry.get(sentNow), entry]);
		}
		let ended = false;
		let unseen = 0;
		function arrived() {
			if (isClosed() || !ended || unseen > 0) {
				return;
			}
			registry.set(
				sentNow,
				registry.get(sentNow).filter((each) => !entries.includes(each)),
			);
		}
		adds(sent);
		return run(adds).pipe(
			Effect.updateService(CommandSignal, (outer) => (state) => {
				outer(state);
				if (state === "accepted") {
					unseen += 1;
				} else if (state === "reflected") {
					unseen -= 1;
					arrived();
				}
			}),
			Effect.onExit((exit) =>
				Effect.sync(() => {
					ended = true;
					unseen = exit._tag === "Success" ? unseen : 0;
					arrived();
				}),
			),
		);
	});
}
