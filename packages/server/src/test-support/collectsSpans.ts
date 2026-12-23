import { Effect } from "effect";
import { type OtlpSpan, otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";

export interface SpanCollector {
	readonly untilSpan: (name: string) => Effect.Effect<OtlpSpan, unknown>;
}

export const collectsSpans = Effect.fnUntraced(function* (state: { collector?: SpanCollector; readonly env: Record<string, string> }) {
	const receiver = yield* otlpReceiver();
	state.collector = {
		untilSpan: (name) => receiver.untilSpan((span) => span.name === name, { name: `${name} span reaches the collector` }),
	};
	Object.assign(state.env, { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1", "OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url });
});
