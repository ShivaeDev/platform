import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Predicate from "effect/Predicate";

export interface VerbCall {
	running: boolean;
}

const RunningVerb = Context.Reference<VerbCall | undefined>("@shivaedev/test-story/RunningVerb", { defaultValue: () => undefined });

export function runningVerb(): VerbCall | undefined {
	const verb = Fiber.getCurrent()?.getRef(RunningVerb);
	return verb?.running === true ? verb : undefined;
}

// A condition is read before every step, which would fill the story with its readouts.
export function untold<A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	return Effect.provideService(effect, RunningVerb, { running: true });
}

export function whileRunning(answer: Effect.Effect<unknown, unknown, unknown>, call: VerbCall) {
	// An SQL statement can be a part of another one only as long as nothing wraps it.
	if (Predicate.hasProperty(answer, "compile")) {
		return answer;
	}
	return answer.pipe(
		Effect.provideService(RunningVerb, call),
		Effect.ensuring(
			Effect.sync(() => {
				call.running = false;
			}),
		),
	);
}
