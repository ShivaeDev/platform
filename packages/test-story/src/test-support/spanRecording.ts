import { Context, Effect } from "effect";
import type { SpanRecorder } from "#server/spanRecorder.ts";

export class Recording extends Context.Service<Recording, SpanRecorder>()("@shivaedev/test-story/tracingApp/Recording") {}

export function tracedAsTheStory<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return Effect.flatMap(Effect.service(Recording), ({ spans, tracer }) => {
		spans.length = 0;
		return effect.pipe(Effect.withSpan("story"), Effect.withTracer(tracer));
	});
}
