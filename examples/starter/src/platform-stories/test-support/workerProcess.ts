import { writeSync } from "node:fs";
import process from "node:process";
import { createInterface } from "node:readline";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Effect, Layer, Schema, Stream } from "effect";
import { TestClock } from "effect/testing";
import { hostTime } from "@shivaedev/test-kits/host/time.ts";
import { applicationWorker } from "#server/applicationWorker.ts";
import { workerTeardown } from "#server/workerTeardown.ts";
import { testPoolSizes } from "#test-support/host.ts";

const PassTime = Schema.fromJsonString(Schema.Struct({ poll: Schema.Boolean, seconds: Schema.Number }));

NodeRuntime.runMain(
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
		yield* Layer.launch(
			applicationWorker({ poolSizes: testPoolSizes }).pipe(
				Layer.provide(time.layer),
				Layer.tap(() => Effect.sync(() => writeSync(3, "started\n"))),
			),
		).pipe(TestClock.withLive);
	}).pipe(Effect.scoped, Effect.provide(TestClock.layer())),
	{ teardown: workerTeardown },
);
