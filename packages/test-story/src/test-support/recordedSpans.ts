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
		names: recorder.names,
		paths: recorder.paths,
		recorderScopeCloses: () => {
			story.tell("the scope that acquired the recorder closes");
			return Scope.close(lifetime, Exit.void);
		},
		traces: (name: string, child?: string) => {
			story.tell(child === undefined ? `the code traces ${name}` : `the code traces ${child} inside ${name}`);
			return (child === undefined ? Effect.void : Effect.void.pipe(Effect.withSpan(child))).pipe(
				Effect.withSpan(name),
				Effect.provide(recorder.layer),
			);
		},
	}),
});
