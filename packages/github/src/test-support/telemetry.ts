import { Effect, Layer, Logger, References } from "effect";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";

// The GitHub kit reads rate-limit logs as well as spans, so it adds a recording logger beside the shared span recorder.
export const telemetry = Effect.gen(function* () {
	const recorder = yield* spanRecorder;
	const logs: { readonly annotations: Readonly<Record<string, unknown>>; readonly message: unknown }[] = [];
	const logger = Logger.make(({ fiber, message }) => {
		logs.push({ annotations: fiber.getRef(References.CurrentLogAnnotations), message });
	});
	return {
		layer: Layer.mergeAll(Logger.layer([logger]), recorder.layer, Layer.succeed(References.MinimumLogLevel, "All")),
		logs,
		names: recorder.names,
		spans: recorder.spans,
	};
});
