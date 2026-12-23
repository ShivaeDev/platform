import { Effect, Exit, Scope } from "effect";
import { spanRecorder } from "#server/spanRecorder.ts";
import { storyKit } from "#server/storyKit.ts";

export const recordedSpans = storyKit({
	*create() {
		const lifetime = yield* Scope.fork(yield* Scope.Scope);
		const recorder = yield* spanRecorder.pipe(Scope.provide(lifetime));
		return { lifetime, recorder };
	},
	name: "span recorder",
	stages: [],
	verbs: ({ lifetime, recorder }, story) => ({
		attributeValues: recorder.attributeValues,
		names: recorder.names,
		recorderScopeCloses: () => {
			story.tell("the scope that acquired the recorder closes");
			return Scope.close(lifetime, Exit.void);
		},
		traces: (name: string) => {
			story.tell(`the code traces ${name}`);
			return Effect.void.pipe(Effect.withSpan(name), Effect.provide(recorder.layer));
		},
		tracesWithAttribute: (name: string, key: string, value: string) => {
			story.tell(`the code traces ${name} with ${key} set to ${value}`);
			return Effect.void.pipe(Effect.withSpan(name, { attributes: { [key]: value } }), Effect.provide(recorder.layer));
		},
	}),
});
