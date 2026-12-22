import { Context, Data, Effect, Layer } from "effect";
import { it } from "vitest";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { note, releasedOnClose } from "#test/lifecycleLog.ts";

class StartupFailure extends Data.TaggedError("StartupFailure")<{ readonly message: string }> {}

class Connection extends Context.Service<Connection, string>()("@shivaedev/test/test/Connection") {}

const { effectApp } = makeEffectIt({
	layer: Layer.effect(
		Connection,
		Effect.gen(function* () {
			yield* releasedOnClose("the worker's connection");
			return yield* new StartupFailure({ message: "database connection refused during worker startup" });
		}),
	),
	makeHarness: () => Effect.void,
});

effectApp("a test of the worker", function* () {
	yield* Connection;
	yield* note("the test body ran");
});

effectApp.each(["worker"])("a table test of the %s", function* () {
	yield* Connection;
	yield* note("the table body ran");
});

it("a test without the worker", () => Effect.runSync(note("the test without the worker ran")));
