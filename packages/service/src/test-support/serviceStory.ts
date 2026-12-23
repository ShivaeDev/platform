import { Cause, Context, Effect, Exit, Layer, Scope } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { CallerNumber, counterService, Greeting, type Recorder } from "#test/serviceFixtures.ts";

function ending(exit: Exit.Exit<unknown, unknown>): unknown {
	if (Exit.isSuccess(exit)) {
		return exit.value;
	}
	return `${exit.cause.reasons[0]?._tag}: ${Cause.prettyErrors(exit.cause)[0]?.message}`;
}

export const serviceStory = storyKit({
	*create() {
		const recorder: Recorder = { initializerRuns: 0, released: [] };
		const counter = counterService(recorder);
		const layerScope = yield* Scope.fork(yield* Effect.scope);
		const live = counter.layer.pipe(Layer.provide(Layer.succeed(Greeting, "from the Layer")));
		return {
			build: yield* Effect.cached(Effect.map(Layer.buildWithScope(live, layerScope), Context.get(counter))),
			callerScope: yield* Scope.fork(yield* Effect.scope),
			layerScope,
			recorder,
		};
	},
	inspect: ({ recorder }) => recorder,
	name: "defined service",
	stages: [],
	verbs: ({ build, callerScope, layerScope, recorder }, story) => ({
		call: (method: "count" | "crash" | "fail") => {
			story.tell(`the caller calls ${method}`);
			return Effect.flatMap(build, (service) => Effect.map(Effect.exit(service[method]()), ending));
		},
		closeCallerScope: () => {
			story.tell("the caller closes its scope");
			return Scope.close(callerScope, Exit.void);
		},
		closeLayer: () => {
			story.tell("the owner closes the Layer's scope");
			return Scope.close(layerScope, Exit.void);
		},
		greetFrom: (greeting: string) => {
			story.tell(`the caller asks for a greeting and provides "${greeting}" itself`);
			return Effect.flatMap(build, (service) => service.greet()).pipe(Effect.provideService(Greeting, greeting));
		},
		initializerRuns: () => Effect.sync(() => recorder.initializerRuns),
		openResource: () => {
			story.tell("the caller opens a resource in its own scope");
			return Effect.flatMap(build, (service) => Scope.provide(service.open(), callerScope));
		},
		released: () => Effect.sync(() => [...recorder.released]),
		wrapNumber: (number: number) => {
			story.tell(`the caller provides ${number} and gives the generic method an effect that reads it`);
			return Effect.flatMap(build, (service) => service.wrap(CallerNumber)).pipe(Effect.provideService(CallerNumber, number));
		},
	}),
});
