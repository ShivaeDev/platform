import { existsSync, globSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { type Context, Effect, Fiber, FileSystem, Option, type Scope, Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ciApplication } from "#test/ciApplication.ts";
import { type CliAnswer, cliVerbs } from "#test/cliAnswers.ts";
import { type Output, qualityArgs } from "#testing/adapters/cli.ts";
import { isolatedEnvironment } from "#testing/adapters/git.ts";
import { sharedServices } from "#testing/adapters/sharedServices.ts";
import { config, defaultTree, removeSeededTrees } from "#testing/adapters/tree.ts";

const PACKAGE_JSON = `{
	"name": "app",
	"type": "module",
	"scripts": {
		"start": "node src/value.ts",
		"test": "vitest run"
	}
}
`;

interface RunningQuality {
	answer: CliAnswer | undefined;
	command: string;
	files: readonly string[];
	readonly output: Output;
	readonly root: string;
	started: Started | undefined;
	readonly temporary: string;
	readonly tool: string;
}

interface Started {
	readonly exit: Fiber.Fiber<number, unknown>;
	readonly pid: number;
	readonly readers: readonly Fiber.Fiber<void, unknown>[];
	readonly tool: number;
}

function filesOf(root: string): readonly string[] {
	return globSync("**", { cwd: root, exclude: (path) => path === "node_modules" || path === "jiti" })
		.filter((path) => path !== ".")
		.toSorted();
}

function isAlive(pid: number): boolean {
	try {
		return process.kill(pid, 0);
	} catch {
		return false;
	}
}

function started(engine: RunningQuality): Started {
	if (engine.started === undefined) {
		throw new Error("Declare which tool quality waits for");
	}
	return engine.started;
}

// The tool that quality waits for writes its process id into a FIFO, so reading it returns once that tool runs.
const start = Effect.fnUntraced(function* (
	engine: RunningQuality,
): Effect.fn.Return<void, unknown, Context.Service.Identifier<typeof ChildProcessSpawner.ChildProcessSpawner> | Scope.Scope> {
	engine.files = filesOf(engine.root);
	const child = yield* startCommand(process.execPath, qualityArgs([engine.command]), {
		cwd: engine.root,
		env: { ...isolatedEnvironment(engine.temporary), "NODE_COMPILE_CACHE": join(tmpdir(), "node-compile-cache"), "TMPDIR": engine.temporary },
	});
	const exit = yield* Effect.forkScoped(child.exitCode);
	const readers = yield* Effect.forEach(["stderr", "stdout"] as const, (stream) =>
		child[stream].pipe(
			Stream.runForEach((line) =>
				Effect.sync(() => {
					engine.output[stream] += `${line}\n`;
				}),
			),
			Effect.forkScoped,
		),
	);
	const waiting = yield* startCommand("cat", [engine.tool]);
	const tool = yield* Effect.raceFirst(
		Stream.runHead(waiting.stdout),
		Effect.flatMap(Fiber.join(exit), (code) => Effect.die(new Error(`quality exited ${code} before its tool ran: ${engine.output.stderr}`))),
	);
	engine.started = { exit, pid: child.pid, readers, tool: Number(Option.getOrThrow(tool)) };
});

export const runningQuality = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const temporary = yield* (yield* FileSystem.FileSystem).makeTempDirectoryScoped({ prefix: "quality-running-" });
		const fifos = yield* (yield* FileSystem.FileSystem).makeTempDirectoryScoped({ prefix: "quality-running-tool-" });
		const engine: RunningQuality = {
			answer: undefined,
			command: "",
			files: [],
			output: { stderr: "", stdout: "" },
			root: defaultTree(config('{ sources: ["src"] }')),
			started: undefined,
			temporary,
			tool: join(fifos, "tool"),
		};
		yield* runCommand("mkfifo", [engine.tool]);
		return engine;
	},
	inspect: ({ answer, output }) => ({ answer, output }),
	layer: sharedServices,
	name: "Quality while it runs",
	stages: ["repository"],
	verbs: (engine, story) => ({
		...cliVerbs(engine, story.tell),
		interrupted: () => Effect.map(Fiber.join(started(engine).exit), (code) => (code === 130 ? "interrupted" : `exited ${code}`)),
		interrupts: Effect.fn("RunningQuality.interrupts")(function* () {
			story.tell("the author presses Ctrl-C");
			const { exit, pid, readers } = started(engine);
			// The executable passes the signal on to the process it starts, so a signal to their group would reach that one twice and kill it while it exits.
			process.kill(pid, "SIGINT");
			yield* Fiber.await(exit);
			yield* Effect.forEach(readers, Fiber.join);
		}),
		leftBehind: () => Effect.sync(() => [...filesOf(engine.root).filter((path) => !engine.files.includes(path)), ...filesOf(engine.temporary)]),
		ownErrors: () => Effect.sync(() => engine.output.stderr.split("\n").filter((line) => line.startsWith("quality:"))),
		reads: (path: string) => Effect.sync(() => (existsSync(join(engine.root, path)) ? readFileSync(join(engine.root, path), "utf8") : undefined)),
		removes: (path: string) =>
			Effect.sync(() => {
				story.tell(`the author removes ${path}`);
				rmSync(join(engine.root, path));
			}),
		toolIsRunning: () => Effect.sync(() => isAlive(started(engine).tool)),
	}),
});

export const lintWaitsForKnip = runningQuality.trait(
	"repository",
	"quality lint runs Knip, which waits inside the repository's Vitest config",
	function* (engine) {
		writeFileSync(join(engine.root, "package.json"), PACKAGE_JSON);
		writeFileSync(
			join(engine.root, "vitest.config.mjs"),
			`import { writeFileSync } from "node:fs";
import { MessageChannel } from "node:worker_threads";
new MessageChannel().port1.on("message", () => {});
writeFileSync(${JSON.stringify(engine.tool)}, String(process.pid));
await new Promise(() => {});
export default {};
`,
		);
		engine.command = "lint";
		yield* start(engine);
	},
);

export const ciWaitsForTypecheck = runningQuality.trait(
	"repository",
	"quality ci runs a typecheck that waits, after lint failed",
	function* (engine) {
		const application = ciApplication({ lint: "exit 1", typecheck: `echo $$ > '${engine.tool}' && sleep 60` });
		writeFileSync(join(engine.root, application.path), application.content);
		engine.command = "ci";
		yield* start(engine);
	},
);
