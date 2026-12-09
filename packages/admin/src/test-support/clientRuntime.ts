import { Clock, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";

export const clientRuntime = Effect.gen(function* () {
	const runtime = Atom.context({ memoMap: Layer.makeMemoMapUnsafe() });
	runtime.addGlobalLayer(Layer.succeed(Clock.Clock, yield* Clock.Clock));
	// At the middle of Effect's random range every jittered retry waits exactly its base delay, so a story can step to it.
	runtime.addGlobalLayer(randomDraw(0.5));
	return runtime;
});
