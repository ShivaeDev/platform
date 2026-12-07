import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Deferred, Effect, Fiber, Stream } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type CommandOptions, commandOutput, missingExecutable, runCommand, startCommand } from "#runCommand.ts";

export const KIT_DIRECTORY = fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/u, "");
const ABSENT = "shivaedev-command-absent-executable";

export const command = storyKit({
	*create() {
		const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
		const child = yield* Deferred.make<ChildProcessSpawner.ChildProcessHandle>();
		const started = yield* Deferred.make<void>();
		// Calls through to the real spawner and only records the child and its first output, so a story can watch it.
		const watched = ChildProcessSpawner.make(
			Effect.fn("CommandStory.spawn")(function* (spawned) {
				const handle = yield* spawner.spawn(spawned);
				yield* Deferred.succeed(child, handle);
				return { ...handle, stdout: handle.stdout.pipe(Stream.tap(() => Deferred.succeed(started, undefined))) };
			}),
		);
		const running = yield* Deferred.make<Fiber.Fiber<string, unknown>>();
		return { child, running, started, watched };
	},
	layer: NodeServices.layer,
	name: "command",
	stages: [],
	verbs: (engine, story) => {
		function node(script: string, args: readonly string[]) {
			return [process.execPath, ["--eval", script, "--", ...args]] as const;
		}
		return {
			childRunning: () => Effect.flatMap(Deferred.await(engine.child), (child) => child.isRunning),
			interrupt: Effect.fn("CommandStory.interrupt")(function* () {
				story.tell("the caller interrupts the command");
				yield* Fiber.interrupt(yield* Deferred.await(engine.running));
			}),
			missingExecutable: () => {
				story.tell(`the caller runs ${ABSENT}, which is not installed`);
				return runCommand(ABSENT, []).pipe(
					Effect.as("ran"),
					Effect.catchTag("PlatformError", (error) =>
						Effect.succeed(missingExecutable(error) ? "missing executable" : `other failure: ${error.message}`),
					),
				);
			},
			output: (script: string, args: readonly string[] = [], options: CommandOptions = {}) => {
				story.tell(`the caller reads the output of a script that runs ${JSON.stringify(script)}`);
				return commandOutput(...node(script, args), options).pipe(
					Effect.catchTag("CommandFailed", ({ exitCode, message, stderr }) => Effect.succeed({ exitCode, message, stderr })),
				);
			},
			result: (script: string, options: CommandOptions = {}) => {
				story.tell(`the caller runs a script that runs ${JSON.stringify(script)}`);
				return runCommand(...node(script, []), options);
			},
			signalWhileRunning: Effect.fn("CommandStory.signalWhileRunning")(function* () {
				story.tell("the caller starts a script that writes once and waits for SIGUSR2, then sends it SIGUSR2");
				const running = yield* startCommand(
					...node(
						"process.on('SIGUSR2', () => { process.stdout.write('got SIGUSR2'); process.exit(0); }); process.stdout.write('ready '); setInterval(() => {}, 60_000);",
						[],
					),
				).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, engine.watched));
				yield* Deferred.await(engine.started);
				yield* running.kill("SIGUSR2");
				return yield* running.result;
			}),
			startWaiting: Effect.fn("CommandStory.startWaiting")(function* () {
				story.tell("the caller runs a script that writes once and then waits forever");
				const fiber = yield* commandOutput(...node("process.stdout.write('ready'); setInterval(() => {}, 60_000);", [])).pipe(
					Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, engine.watched),
					Effect.forkScoped,
				);
				yield* Deferred.succeed(engine.running, fiber);
				yield* Deferred.await(engine.started);
			}),
			throughParent: (interactive: boolean) => {
				story.tell(`a parent process that this story types into runs a child that copies its stdin${interactive ? " interactively" : ""}`);
				return commandOutput(
					process.execPath,
					["--conditions=@shivaedev/source", `${KIT_DIRECTORY}/interactiveParent.ts`, interactive ? "interactive" : "closed"],
					{
						input: "typed",
					},
				);
			},
		};
	},
});
