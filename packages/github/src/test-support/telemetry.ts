import { Effect, Layer, References } from "effect";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";

// The GitHub kit reads rate-limit logs as well as spans, so it records both.
export const telemetry = Effect.gen(function* () {
	const recorder = yield* spanRecorder;
	const logs = yield* logRecorder;
	return {
		layer: Layer.mergeAll(logs.layer, recorder.layer, Layer.succeed(References.MinimumLogLevel, "All")),
		logs: logs.logs,
		names: recorder.names,
		spans: recorder.spans,
	};
});
