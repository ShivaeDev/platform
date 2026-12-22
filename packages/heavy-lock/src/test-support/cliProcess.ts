import process from "node:process";
import { fileURLToPath } from "node:url";
import { type Cause, Deferred, Effect, Fiber, Queue, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";

export const CLI_ARGUMENTS = [
	"--conditions=@shivaedev/source",
	"--import",
	fileURLToPath(new URL("./cliClock.ts", import.meta.url)),
	fileURLToPath(new URL("../cli.ts", import.meta.url)),
];

export const STORY_CLOCK_CHANNEL = "HEAVY_LOCK_STORY_CLOCK_CHANNEL";

export interface CliRun {
	readonly advanceTo: (time: number) => Effect.Effect<void>;
	readonly exited: Effect.Effect<number | null>;
	readonly nextPoll: Effect.Effect<number>;
	readonly pid: number;
	readonly printsOrExits: (line: string) => Effect.Effect<void>;
	readonly release: Effect.Effect<void>;
	readonly settled: Effect.Effect<void>;
	readonly state: () => string;
	readonly stderr: () => string;
	readonly stdout: () => string;
}

export const startCli = Effect.fn("LockStory.startCli")(function* (args: readonly string[], env: Record<string, string>, now: number, cwd?: string) {
	const input = yield* Queue.unbounded<string, Cause.Done>();
	const clock = yield* Queue.unbounded<string, Cause.Done>();
	const child = yield* startCommand(process.execPath, [...CLI_ARGUMENTS, ...args], {
		channel: Stream.fromQueue(clock),
		cwd,
		env: { ...env, [STORY_CLOCK_CHANNEL]: String(process.pid), "HEAVY_LOCK_STORY_TIME": String(now) },
		input: Stream.fromQueue(input),
		killSignal: "SIGKILL",
	});
	const nextPoll = yield* Deferred.make<number>();
	const settled = yield* Deferred.make<void>();
	const awaitedLines = new Map<string, Deferred.Deferred<void>>();
	let status: number | null | undefined;
	let stdout = "";
	let stderr = "";
	function state() {
		if (status !== undefined) {
			return `exited with ${status}`;
		}
		if (stdout.startsWith("running\n")) {
			return "running";
		}
		return stderr.includes("heavy-process lock: waiting for") ? "waiting" : "starting";
	}
	const checkLines = Effect.suspend(() =>
		Effect.forEach(awaitedLines, ([line, printed]) => (stdout.includes(`${line}\n`) ? Deferred.succeed(printed, undefined) : Effect.void), {
			discard: true,
		}),
	);
	const check = Effect.suspend(() =>
		state() !== "starting" && (state() !== "waiting" || Deferred.isDoneUnsafe(nextPoll)) ? Deferred.succeed(settled, undefined) : Effect.void,
	);
	function collect(lines: Stream.Stream<string, unknown>, append: (line: string) => void) {
		return Effect.forkScoped(
			Effect.orDie(
				Stream.runForEach(lines, (line) =>
					Effect.andThen(
						Effect.sync(() => append(`${line}\n`)),
						Effect.andThen(check, checkLines),
					),
				),
			),
		);
	}
	const output = yield* collect(child.stdout, (line) => {
		stdout += line;
	});
	const errors = yield* collect(child.stderr, (line) => {
		stderr += line;
	});
	yield* Effect.forkScoped(Effect.orDie(Stream.runForEach(child.channel, (time) => Effect.andThen(Deferred.succeed(nextPoll, Number(time)), check))));
	const exit = yield* Effect.forkScoped(
		Effect.gen(function* () {
			// Node reports no exit code for a CLI that a signal stopped.
			const code = yield* Effect.orElseSucceed(child.exitCode, () => null);
			yield* Fiber.join(output);
			yield* Fiber.join(errors);
			status = code;
			yield* check;
			return code;
		}),
	);
	// Ending standard input first lets a command that reads it finish before the group is killed.
	yield* Effect.addFinalizer(() =>
		Queue.end(input).pipe(
			Effect.andThen(Effect.suspend(() => (status === undefined ? Effect.ignore(child.kill("SIGKILL")) : Effect.void))),
			Effect.andThen(Fiber.await(exit)),
		),
	);
	return {
		advanceTo: (time: number) => Effect.asVoid(Queue.offer(clock, `${time}\n`)),
		exited: Fiber.join(exit),
		nextPoll: Deferred.await(nextPoll),
		pid: child.pid,
		printsOrExits: (line: string) =>
			Effect.gen(function* () {
				const printed = yield* Deferred.make<void>();
				awaitedLines.set(line, printed);
				yield* checkLines;
				yield* Effect.raceFirst(Deferred.await(printed), Effect.asVoid(Fiber.join(exit)));
			}),
		release: Effect.asVoid(Queue.offer(input, "\n")),
		settled: Deferred.await(settled),
		state,
		stderr: () => stderr,
		stdout: () => stdout,
	} satisfies CliRun;
});
