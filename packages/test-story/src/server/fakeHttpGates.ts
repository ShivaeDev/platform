import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import { fakeHttpSelection } from "#server/fakeHttpSelection.ts";
import type { FakeHttpHold, FakeHttpHoldOptions, FakeHttpRequest } from "#server/fakeHttpService.ts";

const TOLD = {
	hold: { entered: "has a waiting request", made: "held", released: "released" },
	stall: { entered: "body stalled", made: "body will stall", released: "body released" },
};

export function fakeHttpGates(tell: (line: string) => void, kind: "hold" | "stall") {
	const told = TOLD[kind];
	const gates = new Map<string, { enter: () => Promise<void>; matches: ReturnType<typeof fakeHttpSelection>["matches"] }>();
	return {
		at: (route: string, request: FakeHttpRequest) => [...gates.values()].find((gate) => gate.matches(route, request)),
		make: Effect.fnUntraced(function* (route: string, { once = false, params }: FakeHttpHoldOptions = {}) {
			const { label, matches } = fakeHttpSelection(route, params);
			if (gates.has(label)) {
				return yield* Effect.die(
					new Error(`Fake HTTP route "${route}" already has a ${kind}.\nhelp: Release its current ${kind} before scripting another.`),
				);
			}
			const waiting = yield* Deferred.make<void>();
			// The server enters a gate from its request callback, so registering the gate is a side effect.
			const release = yield* Effect.sync(() => {
				const released = Promise.withResolvers<void>();
				let entered = false;
				const gate = {
					enter: () => {
						entered = true;
						tell(`fake HTTP ${label} ${told.entered}`);
						Deferred.doneUnsafe(waiting, Effect.void);
						return released.promise;
					},
					matches: (name: string, request: FakeHttpRequest) => !(once && entered) && matches(name, request),
				};
				gates.set(label, gate);
				return () => {
					if (gates.get(label) === gate) {
						gates.delete(label);
						released.resolve();
						tell(`fake HTTP ${label} ${told.released}`);
					}
				};
			});
			tell(`fake HTTP ${label} ${told.made}`);
			return { release: Effect.sync(release), waiting: Deferred.await(waiting) } satisfies FakeHttpHold;
		}),
	};
}
