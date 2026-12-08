import process from "node:process";
import { fileURLToPath } from "node:url";
import { Cause, Deferred, Effect, Exit, Fiber, Stream } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";
import { checkRepository } from "#check.ts";
import { planRelease } from "#planner.ts";
import { readHistory } from "#readHistory.ts";

const pendingGit = fileURLToPath(new URL("./pendingGit.ts", import.meta.url));

export function effectApi(root: string, tell: (line: string) => void) {
	let reading: Fiber.Fiber<unknown, unknown> | undefined;
	let git: ChildProcessSpawner.ChildProcessHandle | undefined;

	function historyRead() {
		if (reading === undefined) {
			throw new Error("Start a history read first.");
		}
		return reading;
	}

	return {
		checkThroughEffect: () => {
			tell("the Effect caller checks the repository and handles only GitError");
			return checkRepository(root).pipe(
				Effect.as("valid"),
				Effect.catchTag("GitError", (error) =>
					Effect.succeed({
						cause: error.cause,
						causeEnumerable: Object.prototype.propertyIsEnumerable.call(error, "cause"),
						tag: error._tag,
					}),
				),
			);
		},
		gitHistoryRunning: () => {
			if (git === undefined) {
				throw new Error("Start a history read first.");
			}
			return git.isRunning;
		},
		historyReadStatus: () =>
			Effect.sync(() => {
				const result = historyRead().pollUnsafe();
				if (result === undefined) {
					return "reading";
				}
				if (Exit.isSuccess(result)) {
					return "completed";
				}
				return Cause.hasInterruptsOnly(result.cause) ? "interrupted" : Cause.pretty(result.cause);
			}),
		interruptHistoryRead: () => {
			tell("the Effect caller interrupts the pending history read");
			return Fiber.interrupt(historyRead()).pipe(Effect.timeout("5 seconds"));
		},
		planThroughEffect: () => {
			tell("the Effect caller plans the release and handles only ReleaseError");
			return planRelease(root).pipe(
				Effect.as("planned"),
				Effect.catchTag("ReleaseError", (error) => Effect.succeed({ message: error.message, tag: error._tag })),
			);
		},
		startHistoryRead: () =>
			Effect.gen(function* () {
				tell("the Effect caller reads history while the external Git listing stays pending");
				const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
				const started = yield* Deferred.make<void>();
				const pending = ChildProcessSpawner.make((command) =>
					Effect.gen(function* () {
						if (command._tag !== "StandardCommand" || command.command !== "git" || command.args[0] !== "ls-tree") {
							return yield* spawner.spawn(command);
						}
						git = yield* spawner.spawn(rewriteCommand(command, { args: [pendingGit], command: process.execPath }));
						return ChildProcessSpawner.makeHandle({
							...git,
							stdout: git.stdout.pipe(Stream.tap(() => Deferred.succeed(started, undefined))),
						});
					}),
				);
				reading = yield* readHistory(root).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, pending), Effect.forkScoped);
				yield* Effect.raceFirst(
					Deferred.await(started),
					Fiber.join(reading).pipe(Effect.andThen(Effect.die(new Error("History read ended before Git signalled it was reading.")))),
				).pipe(Effect.timeout("5 seconds"));
			}),
	};
}
