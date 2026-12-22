import { type Duration, Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { type HostState, io, runtimeOf } from "#test/app-host/state.ts";

function receiverOf(state: HostState) {
	if (state.receiver === undefined) {
		throw new Error("Declare a collector before waiting for its exports");
	}
	return state.receiver;
}

export function timeoutVerbs(state: HostState, tell: (line: string) => void) {
	let closing: Fiber.Fiber<void, unknown> | undefined;
	return {
		exportArrives: (name: string) => {
			tell(`the collector receives the export containing ${name}`);
			return io(() => receiverOf(state).whenReceived(() => receiverOf(state).spans.some((span) => span.name === name)));
		},
		exporterPausePasses: () => {
			tell("the minute passes for which the exporter pauses after a failure");
			return TestClock.adjust("1 minute");
		},
		exportIntervalPasses: (interval: Duration.Input) => {
			tell(`the export interval of ${interval} passes`);
			return untilTimer(interval).pipe(Effect.andThen(TestClock.adjust(interval)));
		},
		exportTimeoutPasses: (timeout: Duration.Input) => {
			tell(`${timeout} pass while the collector holds the export`);
			return TestClock.adjust(timeout).pipe(Effect.andThen(state.logs.untilLogged(({ level }) => level === "Warn", { name: "the host warns" })));
		},
		firstExportArrives: () => {
			tell("the collector receives the host's first export");
			return io(() => receiverOf(state).whenReceived((exports) => exports.length > 0));
		},
		shutdownBegins: () => {
			tell("the app host starts shutting down while the collector holds the export");
			return Effect.gen(function* () {
				// The kit's own close moves the clock by itself, which would hide how long shutdown waits.
				closing = yield* io(() => runtimeOf(state).dispose()).pipe(Effect.forkDetach);
				yield* io(() => receiverOf(state).whenReceived((exports) => exports.length > 0));
			});
		},
		shutdownProgress: () =>
			Effect.sync(() => {
				if (closing === undefined) {
					return "not shutting down";
				}
				return closing.pollUnsafe() === undefined ? "still shutting down" : "shut down";
			}),
		shutdownTimeoutPasses: (timeout: Duration.Input) => {
			tell(`the export timeout of ${timeout} passes`);
			return Effect.gen(function* () {
				yield* TestClock.adjust(timeout);
				if (closing !== undefined) {
					yield* Fiber.await(closing);
				}
			});
		},
	};
}
