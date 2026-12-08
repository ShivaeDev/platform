import process from "node:process";
import { fileURLToPath } from "node:url";
import { Deferred, Effect, Exit, Schema, Stream } from "effect";
import { type RunningCommand, runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { WatchEvent } from "#outputEvent.ts";
import { type Engine, programArguments, waitArguments } from "#test/engine.ts";
import { REPOSITORY } from "#test/githubModel.ts";
import { described } from "#test/readouts.ts";
import { WaitResult } from "#waitResult.ts";

const CLI = fileURLToPath(new URL("../cli.ts", import.meta.url));

const decodeLine = Schema.decodeUnknownSync(Schema.fromJsonString(WatchEvent));
const decodeResult = Schema.decodeUnknownSync(Schema.fromJsonString(WaitResult));

function events(stdout: string) {
	return stdout
		.split("\n")
		.slice(0, -1)
		.map((line) => decodeLine(line));
}

function lines(stdout: string) {
	return events(stdout).map(described);
}

const runNode = Effect.fn("PrWatchStory.runNode")(function* (engine: Engine, args: readonly string[]) {
	const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", CLI, ...args], {
		env: engine.cliEnvironment,
	}).pipe(Effect.timeout("10 seconds"));
	engine.cli = { exit: exitCode, stderr, stdout };
});

const startWatch = Effect.fn("PrWatchStory.startWatch")(function* (engine: Engine, notify: () => void) {
	const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", CLI, ...programArguments(engine)], {
		env: engine.cliEnvironment,
		killSignal: "SIGKILL",
	});
	const printed = Stream.runForEach(child.stdout, (line) =>
		Effect.sync(() => {
			engine.cli.stdout += `${line}\n`;
			notify();
		}),
	);
	const reported = Stream.runForEach(child.stderr, (line) =>
		Effect.sync(() => {
			engine.cli.stderr += `${line}\n`;
		}),
	);
	yield* Effect.forkScoped(
		Effect.gen(function* () {
			yield* Effect.all([printed, reported], { concurrency: "unbounded" });
			engine.cli.exit = yield* child.exitCode;
			notify();
		}),
	);
	return child;
});

export function cliVerbs(engine: Engine, tell: (line: string) => void) {
	let changed = Deferred.makeUnsafe<void>();
	function notify() {
		Deferred.doneUnsafe(changed, Exit.void);
		changed = Deferred.makeUnsafe<void>();
	}
	let running: RunningCommand | undefined;
	return {
		cliEvents: () => Effect.sync(() => events(engine.cli.stdout)),
		cliExit: () => Effect.sync(() => (engine.cli.exit === undefined ? "still running" : `exit code ${engine.cli.exit}`)),
		cliPrinted: () => Effect.sync(() => lines(engine.cli.stdout)),
		cliPrints: (line: string) =>
			Effect.gen(function* () {
				tell(`the piped CLI prints ${line}`);
				while (!lines(engine.cli.stdout).includes(line)) {
					if (engine.cli.exit !== undefined) {
						return yield* Effect.die(new Error(`The CLI exited with ${engine.cli.exit} before printing ${line}`));
					}
					yield* Deferred.await(changed);
				}
			}),
		cliStderr: () => Effect.sync(() => engine.cli.stderr),
		cliStdout: () => Effect.sync(() => engine.cli.stdout),
		cliWaitResults: () =>
			Effect.sync(() =>
				engine.cli.stdout
					.split("\n")
					.slice(0, -1)
					.map((line) => decodeResult(line)),
			),
		credentialsSent: () =>
			Effect.sync(() => [
				...new Set(engine.github.requests.filter(({ path }) => path.startsWith(REPOSITORY)).map(({ authorization }) => authorization ?? "none")),
			]),
		runCli: (...extra: string[]) =>
			Effect.suspend(() => {
				tell(`the CLI runs${extra.length === 0 ? "" : ` with ${extra.join(" ")}`}`);
				return runNode(engine, programArguments(engine, ...extra));
			}),
		runWaitCli: (number: number) =>
			Effect.suspend(() => {
				tell(`the CLI's wait command runs for PR ${number}`);
				return runNode(engine, ["wait", ...waitArguments(engine, number, [])]);
			}),
		startCli: () =>
			Effect.gen(function* () {
				tell("the CLI starts a continuous watch with stdout connected to a pipe");
				running = yield* startWatch(engine, notify);
			}),
		terminateCli: () =>
			Effect.gen(function* () {
				tell("the CLI receives SIGTERM");
				if (running === undefined) {
					return yield* Effect.die(new Error("Start the CLI before terminating it"));
				}
				yield* running.signal("SIGTERM");
				while (engine.cli.exit === undefined) {
					yield* Deferred.await(changed);
				}
			}),
	};
}
