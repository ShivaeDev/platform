import { Effect } from "effect";
import { type BrokenPlugin, brokenCall } from "#native/brokenCall.ts";

// How a plugin answers: at once, never, with a refusal, or late. A phone takes calls in their order, so those after a late one wait for it.
export function callOrder(name: string, broken: BrokenPlugin | undefined) {
	let fault = broken;
	let holdsNext = false;
	let waiting: (() => void)[] = [];
	function takeWaiting() {
		const calls = waiting;
		waiting = [];
		for (const take of calls) {
			take();
		}
	}
	return {
		answers: <A>(answer: () => A | Promise<A>): Promise<A> => {
			if (fault !== undefined) {
				return brokenCall(name, fault)();
			}
			if (!holdsNext && waiting.length === 0) {
				return Promise.resolve(answer());
			}
			holdsNext = false;
			return new Promise<A>((resolve) => {
				waiting.push(() => resolve(answer()));
			});
		},
		answersLate: () =>
			Effect.suspend(() => (waiting.length === 0 ? Effect.die(new Error(`The "${name}" plugin holds no call`)) : Effect.sync(takeWaiting))),
		breaks: (how: BrokenPlugin | undefined) =>
			Effect.sync(() => {
				fault = how;
			}),
		holdsNextCall: () =>
			Effect.sync(() => {
				holdsNext = true;
			}),
	};
}
