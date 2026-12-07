import { Effect, Layer } from "effect";
import { HttpEffect, HttpServerResponse } from "effect/http";
import { spanRecorder } from "#server/spanRecorder.ts";
import { storyKit } from "#server/storyKit.ts";
import { Recording, serverSpans, tracedAsTheStory } from "#test/spanRecording.ts";

export const tracingApp = storyKit({
	around: (effect) => tracedAsTheStory(effect),
	*create() {
		const recorder = yield* Recording;
		const context = yield* Effect.context<never>();
		const handler = HttpEffect.toWebHandlerWith(context)(Effect.succeed(HttpServerResponse.text("ok")).pipe(Effect.withSpan("request work")));
		return { handler, recorder, steps: 0 };
	},
	layer: Layer.effect(Recording, spanRecorder),
	name: "tracing app",
	run: {
		maxSteps: 1,
		*step(engine, tell) {
			yield* Effect.sync(() => {
				engine.steps += 1;
				tell("the engine takes a step");
			}).pipe(Effect.withSpan("story step"));
		},
	},
	stages: ["ready"],
	verbs: (engine, story) => ({
		sendsRequest: (headers?: HeadersInit) =>
			Effect.promise(async () => {
				story.tell("a caller sends a request");
				await (await engine.handler(new Request("http://app.test/", { headers: headers ?? {} }))).text();
			}),
		serverSpans: serverSpans(engine.recorder),
		spansNamed: engine.recorder.spansNamed,
		takesOneStep: () => story.runUntil((current) => current.steps === 1),
	}),
});

export const ready = tracingApp.trait("ready", "the application is ready", () => Effect.void.pipe(Effect.withSpan("story trait")));
