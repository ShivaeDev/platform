import { Console, Effect, Option, Queue } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { type ForwardedSignal, signalledExitCode } from "#adapters/signals.ts";

export type CommandLine = readonly [string, ...string[]];

const COULD_NOT_START = 127;

export function runCommand(commandLine: CommandLine, env: Readonly<Record<string, string>>, signals: Queue.Dequeue<ForwardedSignal>) {
	const [executable, ...args] = commandLine;
	return Effect.scoped(
		Effect.gen(function* () {
			const started = yield* startCommand(executable, args, { env, extendEnv: true, inherit: true, interactive: true }).pipe(
				Effect.map(Option.some),
				Effect.catch((error) => Effect.as(Console.error(`${executable}: ${error.message}`), Option.none())),
			);
			if (Option.isNone(started)) {
				return COULD_NOT_START;
			}
			const running = started.value;
			yield* Queue.take(signals).pipe(
				Effect.flatMap((signal) => Effect.forkScoped(Effect.ignore(running.kill(signal)))),
				Effect.forever,
				Effect.forkScoped,
			);
			return yield* running.result.pipe(
				Effect.map((result) => result.exitCode),
				Effect.catch(signalledExitCode),
			);
		}),
	);
}
