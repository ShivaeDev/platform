import { Clock, Duration, Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { program } from "#program.ts";
import { type Engine, programArguments } from "#test/engine.ts";
import { clockTime, cooldown, healthOf, heartbeat } from "#test/readouts.ts";
import { diagnosticTo } from "#test/watcherVerbs.ts";

function withArguments(extra: readonly string[]) {
	return extra.length === 0 ? "" : ` with ${extra.join(" ")}`;
}

export function processVerbs(engine: Engine, tell: (line: string) => void) {
	const { process } = engine;
	const settled = process.settledUnless(() => engine.github.transport.held().length > 0 || engine.output.state.callback === "pending");
	function run(extra: readonly string[]) {
		return program(programArguments(engine, ...extra), engine.output.emit, diagnosticTo(engine)).pipe(
			Effect.provide(engine.context),
			Effect.provide(randomDraw(engine.draw)),
			Effect.onExit((exit) => Effect.sync(() => engine.output.recordExit(exit))),
		);
	}
	return {
		blockNextOutput: () =>
			Effect.sync(() => {
				tell("the output consumer blocks the next callback until it is interrupted");
				engine.output.state.blockNext = true;
			}),
		cooldownLengths: () => Effect.sync(() => healthOf(engine.lines, "cooldown").map(({ delayMs = 0 }) => `${delayMs / 1000} s`)),
		cooldowns: () => Effect.sync(() => healthOf(engine.lines, "cooldown").map(cooldown)),
		errorKinds: () => Effect.sync(() => healthOf(engine.lines, "error").map(({ errorTag }) => errorTag)),
		errors: () => Effect.sync(() => healthOf(engine.lines, "error").map(({ message }) => message)),
		heartbeats: () => Effect.sync(() => healthOf(engine.lines, "heartbeat").map(heartbeat)),
		heldGitHubConnections: () => Effect.sync(() => engine.github.transport.held().length),
		howItStopped: () =>
			Effect.sync(() => {
				const stopped = healthOf(engine.lines, "stopped").at(-1);
				return stopped === undefined ? "still running" : `${stopped.reason} at ${clockTime(stopped.at ?? "")}`;
			}),
		interrupt: () =>
			Effect.gen(function* () {
				tell("the continuous watch is interrupted");
				if (process.state.fiber === undefined) {
					return yield* Effect.die(new Error("Start the watch before interrupting it"));
				}
				yield* Fiber.interrupt(process.state.fiber);
			}),
		lastError: () => Effect.sync(() => healthOf(engine.lines, "error").at(-1)?.message ?? "none"),
		outputCallback: () => Effect.sync(() => engine.output.state.callback),
		programOutcome: () => Effect.sync(() => [...engine.output.state.outcome]),
		refuseNextOutput: () =>
			Effect.sync(() => {
				tell("the application refuses the next event with its own failure");
				engine.output.state.refuseNext = true;
			}),
		refuseStopOutput: () =>
			Effect.sync(() => {
				tell("the output consumer refuses the stopped event with an output failure");
				engine.output.state.failStop = true;
			}),
		runOnce: (...extra: string[]) =>
			Effect.gen(function* () {
				tell(`the watcher runs one round with --once${withArguments(extra)}`);
				engine.roundStart = engine.github.requests.length;
				yield* run(["--once", ...extra]).pipe(Effect.ignore);
			}),
		stalledRequestWaits: (duration: Duration.Input) =>
			Effect.gen(function* () {
				tell(`the unanswered request waits ${String(duration)}`);
				yield* process.until(() => engine.github.transport.held().length > 0);
				const held = engine.github.transport.held();
				const clock = yield* Clock.Clock;
				const target = clock.currentTimeMillisUnsafe() + Duration.toMillis(duration);
				yield* TestClock.setTime(target);
				yield* engine.github.transport.abandoned(held);
				yield* settled;
			}),
		startWatch: (...extra: string[]) =>
			Effect.gen(function* () {
				tell(`the continuous watch starts${withArguments(extra)}`);
				engine.roundStart = engine.github.requests.length;
				process.state.fiber = yield* Effect.forkChild(
					process.identify(run(extra)).pipe(Effect.provideService(Clock.Clock, process.clock), Effect.ensuring(Effect.sync(process.finished))),
				);
				yield* settled;
			}),
		timePasses: (duration: Duration.Input) =>
			Effect.gen(function* () {
				tell(`${String(duration)} pass`);
				const clock = yield* Clock.Clock;
				const target = clock.currentTimeMillisUnsafe() + Duration.toMillis(duration);
				yield* settled;
				while (!process.state.finished && process.state.wakeAt !== undefined && process.state.wakeAt <= target) {
					yield* TestClock.setTime(process.state.wakeAt);
					yield* settled;
				}
				yield* TestClock.setTime(target);
			}),
	};
}
