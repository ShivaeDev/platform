import { type Duration, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

// Counts on the runtime's Clock while it is mounted.
export function runtimeTimer(runtime: Atom.AtomRuntime<unknown, unknown>, duration: Duration.Input, elapsed: () => void) {
	return Atom.make((get) => {
		const services = get(runtime);
		if (AsyncResult.isSuccess(services)) {
			get.addFinalizer(Effect.runCallbackWith(services.value)(Effect.sleep(duration).pipe(Effect.andThen(Effect.sync(elapsed)))));
		}
	}).pipe(Atom.setIdleTTL(0));
}
