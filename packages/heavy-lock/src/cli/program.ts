import { Cause, Console, Deferred, Effect, Queue } from "effect";
import { receiveSignals, signalExitCode } from "#adapters/signals.ts";
import { type CommandLine, runCommand } from "#cli/runCommand.ts";
import { HeavyLockError } from "#error.ts";
import { HeldLock } from "#HeldLock.ts";
import { withHeavyLock } from "#withHeavyLock.ts";

const FAILED = 1;

// A signal while waiting abandons the wait; once the command runs, signals go to the command instead.
function underLock(commandLine: CommandLine) {
	return Effect.scoped(
		Effect.gen(function* () {
			const signals = yield* receiveSignals;
			const acquired = yield* Deferred.make<void>();
			const locked = withHeavyLock(
				Effect.gen(function* () {
					const held = yield* HeldLock;
					yield* Deferred.succeed(acquired, undefined);
					return yield* runCommand(commandLine, held.env, signals);
				}),
				{ command: commandLine.join(" ") },
			);
			const signalledWhileWaiting = Effect.raceFirst(
				Effect.map(Queue.take(signals), (signal) => Effect.succeed(signalExitCode(signal))),
				Effect.as(Deferred.await(acquired), Effect.never),
			).pipe(Effect.flatten);
			return yield* Effect.raceFirst(locked, signalledWhileWaiting);
		}),
	);
}

function report(cause: Cause.Cause<unknown>) {
	const error = Cause.squash(cause);
	return Console.error(error instanceof HeavyLockError ? `heavy-lock: ${error.message}` : `heavy-lock: ${Cause.pretty(cause)}`);
}

export function program(commandLine: CommandLine) {
	return underLock(commandLine).pipe(Effect.catchCause((cause) => Effect.as(report(cause), FAILED)));
}
