import { Context, Data, Deferred, Effect } from "effect";
import { defineService } from "#defineService.ts";
import { genericMethod } from "#genericMethod.ts";

export class Greeting extends Context.Service<Greeting, string>()("@shivaedev/service/story/Greeting") {}
export class CallerNumber extends Context.Service<CallerNumber, number>()("@shivaedev/service/story/CallerNumber") {}

class InitializationFailure extends Data.TaggedError("InitializationFailure")<{ readonly message: string }> {}
class MethodFailure extends Data.TaggedError("MethodFailure")<{ readonly message: string }> {}

export interface Recorder {
	initialization: "succeeds" | "fails" | "waits";
	readonly initializerAcquired: Deferred.Deferred<void>;
	initializerRuns: number;
	readonly released: string[];
	readonly resourceHeld: Deferred.Deferred<void>;
}

function resource(recorder: Recorder, name: string) {
	return Effect.acquireRelease(Effect.void, () =>
		Effect.sync(() => {
			recorder.released.push(name);
		}),
	);
}

export function counterService(recorder: Recorder) {
	return defineService({
		id: "@shivaedev/service/story/Counter",
		initialize: Effect.gen(function* () {
			recorder.initializerRuns += 1;
			yield* resource(recorder, "the initializer's resource");
			yield* Deferred.succeed(recorder.initializerAcquired, undefined);
			if (recorder.initialization === "fails") {
				return yield* new InitializationFailure({ message: "initialization failure" });
			}
			if (recorder.initialization === "waits") {
				return yield* Effect.never;
			}
			return { count: 0, greeting: yield* Greeting };
		}),
		methods: (state) => {
			const counted = Effect.sync(() => {
				state.count += 1;
				return state.count;
			});
			return {
				count: () => counted,
				crash: () => Effect.andThen(counted, Effect.die(new Error("method defect"))),
				fail: () => Effect.andThen(counted, Effect.fail(new MethodFailure({ message: "method failure" }))),
				greet: () => Effect.service(Greeting),
				hold: () =>
					resource(recorder, "the call's resource").pipe(
						Effect.andThen(Deferred.succeed(recorder.resourceHeld, undefined)),
						Effect.andThen(Effect.never),
					),
				open: () => resource(recorder, "the call's resource"),
				wrap: genericMethod(<A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.map(effect, (value) => ({ greeting: state.greeting, value }))),
			};
		},
		requires: [Greeting],
	});
}
