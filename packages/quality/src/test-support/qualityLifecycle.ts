import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ConfigProvider, Console, type Context, Deferred, Effect, Fiber, FileSystem } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { exitCode, explained } from "#adapters/runMain.ts";
import { program } from "#cli/program.ts";
import { services } from "#services.ts";
import { answerOf, type CliAnswer, cliVerbs } from "#test/cliAnswers.ts";
import { capturing, type Output, qualityArgs } from "#testing/adapters/cli.ts";
import { isolatedEnvironment } from "#testing/adapters/git.ts";
import { config, defaultTree, removeSeededTrees } from "#testing/adapters/tree.ts";

export interface RunningTool {
	readonly child: ChildProcessSpawner.ChildProcessHandle;
	readonly path: string;
	readonly sourceConfig?: string;
}

export interface Lifecycle {
	answer: CliAnswer | undefined;
	fiber: Fiber.Fiber<unknown, unknown> | undefined;
	readonly output: Output;
	readonly root: string;
	readonly started: Deferred.Deferred<RunningTool>;
}

// The reader closes its end of the pipe and leaves the FIFO only as it exits, and quality starts once the FIFO reports that exit, so quality writes into a pipe with no reader. The shell prints quality's own exit status, which the pipeline's status hides.
const CLOSED_READER = 'exec 3>&1; mkfifo "$0"; { cat "$0" >/dev/null; "$@" 3>&-; echo "$?" >&3; } | { exec <&- 4>"$0"; }';

const closedReaderRun = Effect.fn("QualityLifecycle.closedReaderRun")(function* (engine: Lifecycle, args: readonly string[]) {
	const fifo = join(yield* (yield* FileSystem.FileSystem).makeTempDirectoryScoped({ prefix: "quality-closed-reader-" }), "reader");
	const run = yield* runCommand("sh", ["-c", CLOSED_READER, fifo, "node", ...qualityArgs(args)], {
		cwd: engine.root,
		env: isolatedEnvironment(engine.root),
	});
	const status = run.stdout.trim();
	if (run.exitCode !== 0 || !/^\d+$/u.test(status)) {
		return yield* Effect.die(
			new Error(`The closed reader pipeline ended with ${run.exitCode} and printed ${JSON.stringify(run.stdout)}: ${run.stderr}`),
		);
	}
	engine.answer = answerOf({ exitCode: Number(status), stderr: run.stderr, stdout: "" });
	return engine.answer;
}, Effect.scoped);

function runningTool(engine: Lifecycle): Effect.Effect<RunningTool> {
	return Deferred.await(engine.started);
}

export function startQuality(engine: Lifecycle, spawner: Context.Service.Shape<typeof ChildProcessSpawner.ChildProcessSpawner>) {
	return program(["lint"], { cwd: engine.root, launch: { options: [], script: "quality" } }).pipe(
		explained,
		Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env: { "HEAVY_PROCESS_LOCK": join(engine.root, "heavy.lock") } })),
		Effect.provideService(Console.Console, capturing(engine.output)),
		Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
		Effect.forkScoped,
	);
}

export const qualityLifecycle = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const engine: Lifecycle = {
			answer: undefined,
			fiber: undefined,
			output: { stderr: "", stdout: "" },
			root: defaultTree(config('{ sources: ["src"] }')),
			started: yield* Deferred.make<RunningTool>(),
		};
		return engine;
	},
	layer: services,
	name: "Quality lifecycle",
	stages: ["repository", "running"],
	verbs: (engine, story) => {
		const cli = cliVerbs(engine, story.tell);
		return {
			...cli,
			interrupts: Effect.fn("QualityLifecycle.interrupts")(function* () {
				story.tell("the author interrupts quality");
				if (engine.fiber === undefined) {
					return yield* Effect.die(new Error("Start quality with a running trait before interrupting it"));
				}
				yield* Fiber.interrupt(engine.fiber);
				engine.answer = answerOf({ exitCode: exitCode(yield* Fiber.await(engine.fiber)), ...engine.output });
			}),
			outcome: () => Effect.map(cli.outcome(), (outcome) => (outcome === "exited 130" ? "interrupted" : outcome)),
			pipesToClosedReader: (...args: readonly string[]) =>
				Effect.suspend(() => {
					story.tell(`the author pipes quality ${args.join(" ")} into a reader that has already exited`);
					return closedReaderRun(engine, args);
				}),
			strayBiomeConfigs: () => Effect.sync(() => readdirSync(engine.root).filter((file) => file.startsWith(".quality-biome-"))),
			temporaryKnipSourceConfigExists: () =>
				Effect.map(runningTool(engine), ({ sourceConfig }) => sourceConfig !== undefined && existsSync(sourceConfig)),
			toolConfigExists: () => Effect.map(runningTool(engine), ({ path }) => existsSync(path)),
			toolIsRunning: () => Effect.flatMap(runningTool(engine), ({ child }) => child.isRunning),
		};
	},
});

export const crashingRule = qualityLifecycle.trait("repository", "a local rule's named check function throws", (engine) => {
	writeFileSync(
		join(engine.root, "quality.config.ts"),
		`import { defineRule } from "@shivaedev/quality/rule.ts";
export default { local: [defineRule({ id: "local/crash", description: "Checks a local policy.", check: function crashRule() { throw new Error("policy crashed"); } })] };
`,
	);
});

export function malformedBiomeVcs(value: unknown) {
	return qualityLifecycle.trait("repository", `biome.json extends the quality preset and sets vcs to ${JSON.stringify(value)}`, (engine) => {
		writeFileSync(join(engine.root, "biome.json"), JSON.stringify({ extends: ["@shivaedev/quality/biome/preset.json"], vcs: value }));
	});
}
