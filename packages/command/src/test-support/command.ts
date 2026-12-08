import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Deferred, Effect, Fiber, FileSystem, Option, Path, Sink, Stream } from "effect";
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
			channel: Effect.fn("CommandStory.channel")(function* (sent: readonly string[]) {
				story.tell(`the caller sends ${JSON.stringify(sent)} over the channel to a script that answers each line in capitals`);
				const running = yield* startCommand(
					...node(
						"const socket = new (require('node:net').Socket)({ fd: 3 }); let rest = ''; socket.setEncoding('utf8'); socket.on('data', (text) => { const lines = (rest + text).split('\\n'); rest = lines.pop(); for (const line of lines) socket.write(line.toUpperCase() + '\\n'); }); socket.on('end', () => socket.end());",
						[],
					),
					{ channel: Stream.fromIterable(sent.map((line) => `${line}\n`)) },
				);
				const [answers, exitCode] = yield* Effect.all([Stream.runCollect(running.channel), running.exitCode], { concurrency: "unbounded" });
				return { answers: [...answers], exitCode };
			}),
			childRunning: () => Effect.flatMap(Deferred.await(engine.child), (child) => child.isRunning),
			interrupt: Effect.fn("CommandStory.interrupt")(function* () {
				story.tell("the caller interrupts the command");
				yield* Fiber.interrupt(yield* Deferred.await(engine.running));
			}),
			lines: Effect.fn("CommandStory.lines")(function* (script: string, options: CommandOptions = {}) {
				story.tell(`the caller reads the lines of a script that runs ${JSON.stringify(script)}`);
				const running = yield* startCommand(...node(script, []), options);
				const [stdout, stderr, exitCode] = yield* Effect.all(
					[Stream.runCollect(running.stdout), Stream.runCollect(running.stderr), running.exitCode],
					{
						concurrency: "unbounded",
					},
				);
				return { exitCode, stderr: [...stderr], stdout: [...stdout] };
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
			runningUntilExit: Effect.fn("CommandStory.runningUntilExit")(function* () {
				story.tell(
					"the caller starts a script that prints ready and exits once it reads a line, asks whether it runs, sends the line and asks again",
				);
				const release = yield* Deferred.make<string>();
				const running = yield* startCommand(...node("console.log('ready'); process.stdin.on('data', () => process.exit(0));", []), {
					input: Stream.fromEffect(Deferred.await(release)),
				});
				yield* Stream.runHead(running.stdout);
				const beforeExit = yield* running.isRunning;
				yield* Deferred.succeed(release, "stop\n");
				const exitCode = yield* running.exitCode;
				return { afterExit: yield* running.isRunning, beforeExit, exitCode };
			}),
			signalAfterReady: Effect.fn("CommandStory.signalAfterReady")(function* () {
				story.tell("the caller starts a script that prints ready and answers SIGUSR2, sends it SIGUSR2 after ready, then stops it");
				const running = yield* startCommand(
					...node(
						"process.on('SIGUSR2', () => console.log('got SIGUSR2')); process.on('SIGTERM', () => { console.log('stopping'); process.exit(0); }); console.log('ready'); setInterval(() => {}, 60_000);",
						[],
					),
				);
				const [first, rest] = yield* Stream.peel(running.stdout, Sink.head());
				yield* running.signal("SIGUSR2");
				const [answer, remaining] = yield* Stream.peel(rest, Sink.head());
				yield* running.kill();
				const later = yield* Stream.runCollect(remaining);
				return { exitCode: yield* running.exitCode, lines: [...Option.toArray(first), ...Option.toArray(answer), ...later] };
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
			stopped: Effect.fn("CommandStory.stopped")(function* (options: CommandOptions = {}) {
				story.tell(
					`the caller starts a script that records the signal that stops it, then leaves its scope${options.killSignal === undefined ? "" : ` with ${options.killSignal}`}`,
				);
				const fs = yield* FileSystem.FileSystem;
				const path = yield* Path.Path;
				const record = path.join(yield* fs.makeTempDirectoryScoped({ prefix: "command-story-" }), "signal");
				const script = `for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { require('fs').writeFileSync(${JSON.stringify(record)}, signal); process.exit(0); }); console.log('ready'); setInterval(() => {}, 60_000);`;
				yield* Effect.scoped(Effect.flatMap(startCommand(...node(script, []), options), (running) => Stream.runHead(running.stdout)));
				return yield* fs.readFileString(record);
			}),
			stubborn: Effect.fn("CommandStory.stubborn")(function* (options: CommandOptions) {
				story.tell("the caller starts a script that ignores SIGTERM, then leaves its scope");
				yield* Effect.scoped(
					Effect.flatMap(
						startCommand(...node("process.on('SIGTERM', () => {}); console.log('ready'); setInterval(() => {}, 60_000);", []), options).pipe(
							Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, engine.watched),
						),
						(running) => Stream.runHead(running.stdout),
					),
				);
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
