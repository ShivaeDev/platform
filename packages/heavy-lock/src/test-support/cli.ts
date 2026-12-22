import process from "node:process";
import { Clock, Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { decodeHolder } from "#holder.ts";
import { type CommandLine, cliEnvironment, commands } from "#test/cliCommands.ts";
import { type CliRun, startCli } from "#test/cliProcess.ts";
import { type Lock, nameOf } from "#test/lock.ts";

function holderIdGiven(engine: Lock, run: CliRun) {
	const id = /^holder id=(?<id>.*)$/mu.exec(run.stdout())?.groups?.id ?? "";
	const lock = /^lock=(?<lock>.*)$/mu.exec(run.stdout())?.groups?.lock ?? "";
	if (id === "") {
		return "no holder id";
	}
	const recorded = Option.filter(decodeHolder(lock), (holder) => holder.id === id);
	return `${nameOf(engine, id, Option.getOrUndefined(Option.map(recorded, ({ pid }) => pid)))}'s holder id`;
}

export function cli(engine: Lock, tell: (line: string) => void) {
	const launch = Effect.fn("LockStory.launch")(function* (name: string, args: readonly string[]) {
		const now = yield* Clock.currentTimeMillis;
		const run = yield* startCli(args, cliEnvironment(engine.lock, engine.env), now, engine.cliOptions.cwd);
		engine.cliRuns[name] = run;
		return run;
	});
	function runOf(name: string) {
		const run = engine.cliRuns[name];
		return run === undefined ? Effect.die(new Error(`The CLI never ran ${name} in this story.`)) : Effect.succeed(run);
	}
	function afterExit<A>(name: string, read: (run: CliRun) => A) {
		return Effect.flatMap(runOf(name), (run) => Effect.map(run.exited, () => read(run)));
	}
	return {
		commands,
		exitCodeOf: (name: string) => Effect.flatMap(runOf(name), (run) => run.exited),
		holderIdGivenTo: (name: string) => afterExit(name, (run) => holderIdGiven(engine, run)),
		invokedWith: (name: string, args: readonly string[]) => {
			tell(`${name} invokes the CLI as heavy-lock ${args.join(" ")}`);
			return Effect.asVoid(Effect.flatMap(launch(name, args), (run) => run.exited));
		},
		pidOf: (name: string) => Effect.map(runOf(name), ({ pid }) => pid),
		pollIntervalPasses: (name: string) =>
			Effect.gen(function* () {
				tell(`${name}'s CLI polling interval passes`);
				const run = yield* runOf(name);
				const time = yield* run.nextPoll;
				yield* TestClock.setTime(time);
				yield* run.advanceTo(time);
				yield* run.exited;
			}),
		printedBy: (name: string) =>
			afterExit(name, (run) =>
				run
					.stderr()
					.replaceAll(engine.directory, "<story directory>")
					.replace(/ since \d\d:\d\d:\d\d /u, " since <time> ")
					.split("\n")
					.filter((line) => line !== ""),
			),
		ranItsCommand: (name: string) => afterExit(name, (run) => run.stdout().startsWith("running\n")),
		receives: (name: string, signal: NodeJS.Signals) =>
			Effect.gen(function* () {
				tell(`${name}'s CLI receives ${signal}`);
				const run = yield* runOf(name);
				process.kill(run.pid, signal);
				yield* run.printsOrExits(`descendant received ${signal}`);
			}),
		releases: (name: string) =>
			Effect.gen(function* () {
				tell(`${name}'s command is released and exits`);
				const run = yield* runOf(name);
				yield* run.release;
				yield* run.exited;
			}),
		runs: (name: string, command: CommandLine) => {
			tell(`${name} runs heavy-lock -- ${command.join(" ")}`);
			return Effect.asVoid(Effect.flatMap(launch(name, ["--", ...command]), (run) => run.exited));
		},
		standardOutputOf: (name: string) => afterExit(name, (run) => run.stdout()),
		starts: (name: string, command: CommandLine) =>
			Effect.gen(function* () {
				tell(`${name} starts heavy-lock -- ${command.join(" ")}`);
				const run = yield* launch(name, ["--", ...command]);
				yield* run.settled;
			}),
		stateOf: (name: string) => Effect.map(runOf(name), (run) => run.state()),
	};
}
