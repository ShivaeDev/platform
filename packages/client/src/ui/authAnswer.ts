import { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";

// One press while the last one still runs waits for the same answer.
export const authAnswer = Effect.fnUntraced(function* <TInput, A, E>(action: Atom.AtomResultFn<TInput, A, E>, input: TInput) {
	const registry = yield* AtomRegistry.AtomRegistry;
	if (!registry.get(action).waiting) {
		registry.set(action, input);
	}
	return yield* AtomRegistry.getResult(registry, action, { suspendOnWaiting: true });
});
