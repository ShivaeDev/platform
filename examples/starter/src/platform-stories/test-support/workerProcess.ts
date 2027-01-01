import { writeSync } from "node:fs";
import process from "node:process";
import { createInterface } from "node:readline";
import { Clock, Effect, Layer, Schema, Stream } from "effect";
import { TestClock } from "effect/testing";
import { start } from "@shivaedev/server/adapters/start.ts";
import { workerHost } from "@shivaedev/server/workerHost.ts";
import { hostTime } from "@shivaedev/test-kits/host/time.ts";
import { app } from "#platform-stories/test-support/with-worker/app.ts";

const PassTime = Schema.fromJsonString(Schema.Struct({ poll: Schema.Boolean, seconds: Schema.Number }));

// The process starts as the worker of an app does, on a clock that the story moves.
start(
	Layer.unwrap(
		Effect.gen(function* () {
			yield* TestClock.setTime(Number(process.argv[2]));
			const time = yield* hostTime();
			yield* Stream.fromAsyncIterable(createInterface({ input: process.stdin }), (cause) => cause).pipe(
				Stream.mapEffect((line) => Schema.decodeUnknownEffect(PassTime)(line)),
				Stream.runForEach(({ poll, seconds }) =>
					time.timePasses(`${seconds} seconds`, { poll }).pipe(Effect.andThen(Effect.sync(() => writeSync(3, "time passed\n")))),
				),
				Effect.forkScoped,
			);
			return workerHost(app).pipe(
				Layer.provide(time.layer),
				Layer.provide(Layer.succeed(Clock.Clock, Clock.Clock.defaultValue())),
				Layer.tap(() => Effect.sync(() => writeSync(3, "started\n"))),
			);
		}),
	).pipe(Layer.provide(TestClock.layer())),
);
