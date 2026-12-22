import { Cause, Context, Deferred, Effect, Exit, Fiber, Layer, Scope } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { CallerNumber, counterService, Greeting, type Recorder } from "#test/serviceFixtures.ts";

function ending(exit: Exit.Exit<unknown, unknown>): unknown {
	if (Exit.isSuccess(exit)) {
		return exit.value;
	}
	return Cause.hasInterruptsOnly(exit.cause) ? "interrupted" : `${exit.cause.reasons[0]?._tag}: ${Cause.prettyErrors(exit.cause)[0]?.message}`;
}

export const serviceStory = storyKit({
	*create() {
		const recorder: Recorder = {
			initialization: "succeeds",
			initializerAcquired: yield* Deferred.make<void>(),
			initializerRuns: 0,
			released: [],
			resourceHeld: yield* Deferred.make<void>(),
		};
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
	inspect: ({ recorder: { initialization, initializerRuns, released } }) => ({ initialization, initializerRuns, released }),
	name: "defined service",
	stages: ["initializer"],
	verbs: ({ build, callerScope, layerScope, recorder }, story) => ({
		build: () => {
			story.tell("the owner builds the service's Layer");
			return Effect.map(Effect.exit(build), ending);
		},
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
		interruptBuild: () => {
			story.tell("the owner interrupts the Layer's build while the initializer holds its resource");
			return Effect.gen(function* () {
				const building = yield* Effect.forkScoped(build);
				yield* Deferred.await(recorder.initializerAcquired);
				yield* Fiber.interrupt(building);
				return ending(yield* Fiber.await(building));
			});
		},
		interruptCall: () => {
			story.tell("the caller interrupts a call that holds a resource");
			return Effect.gen(function* () {
				const service = yield* build;
				const call = yield* Effect.forkScoped(Effect.scoped(service.hold()));
				yield* Deferred.await(recorder.resourceHeld);
				yield* Fiber.interrupt(call);
				return ending(yield* Fiber.await(call));
			});
		},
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

export function initializationFails() {
	return serviceStory.trait("initializer", "the initializer acquires its resource and then fails", ({ recorder }) => {
		recorder.initialization = "fails";
	});
}

export function initializationWaits() {
	return serviceStory.trait("initializer", "the initializer acquires its resource and then waits", ({ recorder }) => {
		recorder.initialization = "waits";
	});
}
