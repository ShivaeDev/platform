import { Deferred, Effect, Exit, Fiber, Option, Scope } from "effect";
import { spanRecorder } from "#server/spanRecorder.ts";
import { storyKit } from "#server/storyKit.ts";

export const recordedSpans = storyKit({
	*create() {
		const lifetime = yield* Scope.fork(yield* Scope.Scope);
		const recorder = yield* spanRecorder.pipe(Scope.provide(lifetime));
		const gate = yield* Deferred.make<void>();
		const waiting: { fiber?: Fiber.Fiber<void> } = {};
		return { gate, lifetime, recorder, waiting };
	},
	name: "span recorder",
	stages: [],
	verbs: ({ gate, lifetime, recorder, waiting }, story) => ({
		attributeValues: recorder.attributeValues,
		names: recorder.names,
		paths: recorder.paths,
		recorderScopeCloses: () => {
			story.tell("the scope that acquired the recorder closes");
			return Scope.close(lifetime, Exit.void);
		},
		slowWorkFinishes: () => {
			story.tell("the slow work finishes");
			return Deferred.succeed(gate, undefined);
		},
		startsSlowWork: (name: string) => {
			story.tell(`the code starts ${name} and keeps its span open`);
			return Deferred.await(gate).pipe(Effect.withSpan(name), Effect.provide(recorder.layer), Effect.forkScoped, Effect.andThen(Effect.yieldNow));
		},
		traces: (name: string, child?: string) => {
			story.tell(child === undefined ? `the code traces ${name}` : `the code traces ${child} inside ${name}`);
			return (child === undefined ? Effect.void : Effect.void.pipe(Effect.withSpan(child))).pipe(
				Effect.withSpan(name),
				Effect.provide(recorder.layer),
			);
		},
		tracesWithAttribute: (name: string, key: string, value: string) => {
			story.tell(`the code traces ${name} with ${key} set to ${value}`);
			return Effect.void.pipe(Effect.withSpan(name, { attributes: { [key]: value } }), Effect.provide(recorder.layer));
		},
		waitForSpanEnd: (name: string) =>
			Effect.gen(function* () {
				waiting.fiber = yield* recorder.whenSpanEnds((span) => span.name === name).pipe(Effect.forkScoped);
				yield* Effect.yieldNow;
			}),
		waitOutcome: () =>
			waiting.fiber === undefined
				? Effect.die("Wait for a span's end first")
				: Effect.map(Fiber.await(waiting.fiber).pipe(Effect.timeoutOption("1 second")), (exit) =>
						Option.isSome(exit) ? "returned" : "still waiting",
					),
		waitStatus: () =>
			waiting.fiber === undefined
				? Effect.die("Wait for a span's end first")
				: Effect.map(
						Effect.sync(() => waiting.fiber?.pollUnsafe()),
						(exit) => (exit === undefined ? "still waiting" : "returned"),
					),
	}),
});
