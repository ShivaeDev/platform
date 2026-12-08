import { Effect, Layer } from "effect";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { host } from "#test/app-host/story.ts";

export const nativeTracing = host.trait("configured", "a native tracer retains application span values", (state) =>
	Effect.gen(function* () {
		const recorder = yield* spanRecorder;
		state.nativeSpans = recorder.spans;
		const build = state.build;
		state.build = () => build(state).pipe(Layer.provide(recorder.layer));
	}),
);
