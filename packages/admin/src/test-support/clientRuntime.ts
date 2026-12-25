import { Effect } from "effect";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";

export const clientRuntime = Effect.gen(function* () {
	const runtime = yield* storyRuntime;
	// At the middle of Effect's random range every jittered retry waits exactly its base delay, so a story can step to it.
	runtime.addGlobalLayer(randomDraw(0.5));
	return runtime;
});
