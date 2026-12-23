import { dirname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Deferred, Effect, FileSystem, Stream } from "effect";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { developmentFiles } from "#test/developmentFiles.ts";

type Child = Effect.Success<ReturnType<typeof startCommand>>;

function recordStartup(ready: Map<string, { pid: number; value: string }>, line: string, expected: number): boolean {
	if (!line.startsWith("APP_READY=")) {
		return false;
	}
	const [kind, pid, ...value] = line.slice("APP_READY=".length).split(":");
	if (kind !== undefined) {
		ready.set(kind, { pid: Number(pid), value: value.join(":") });
	}
	return ready.size === expected;
}

export const developmentApp = storyKit({
	clock: "test",
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "platform-development-" });
		for (const [path, text] of Object.entries(developmentFiles)) {
			yield* fs.writeFileString(join(root, path), text);
		}
		yield* fs.symlink(fileURLToPath(new URL("../../../../node_modules", import.meta.url)), join(root, "node_modules"));
		const runner: { child?: Child } = {};
		const stderr: string[] = [];
		return { ready: new Map<string, { pid: number; value: string }>(), root, runner, stderr };
	},
	layer: NodeServices.layer,
	name: "development application",
	stages: [],
	verbs: (state, story) => ({
		appConditions: () =>
			Effect.sync(() => ({ server: state.ready.get("server")?.value ?? "not started", worker: state.ready.get("worker")?.value ?? "not started" })),
		compiledCodeFolders: () =>
			Effect.gen(function* () {
				const fs = yield* FileSystem.FileSystem;
				return yield* Effect.forEach(["server", "worker"], (kind) =>
					Effect.map(
						fs.readFileString(join(state.root, `${kind}.cache`)),
						(folder) => `${kind}: ${folder === "none" ? folder : relative(state.root, dirname(folder))}`,
					),
				);
			}),
		runnerChildren: () =>
			Effect.gen(function* () {
				const listed = yield* runCommand("ps", ["-A", "-o", "ppid=,command="]);
				return listed.stdout
					.split("\n")
					.map((line) => line.trim())
					.filter((line) => line.startsWith(`${state.runner.child?.pid} `))
					.map((line) => ["server.mjs", "worker.mjs", "vite"].find((name) => line.includes(name)) ?? line)
					.sort((left, right) => left.localeCompare(right));
			}),
		runningAppProcesses: () =>
			Effect.sync(() =>
				[...state.ready]
					.filter(([, { pid }]) => {
						try {
							process.kill(pid, 0);
							return true;
						} catch {
							return false;
						}
					})
					.map(([kind]) => kind)
					.sort((left, right) => left.localeCompare(right)),
			),
		*start(options: { readonly publicUrl?: string; readonly worker?: false } = {}) {
			const entries = options.worker === false ? [] : ["worker.mjs"];
			story.tell(
				`the development runner starts an application ${options.worker === false ? "without a worker" : "with a worker"}${options.publicUrl === undefined ? "" : ` with PUBLIC_URL=${options.publicUrl}`}`,
			);
			const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", "runner.mjs", ...entries], {
				cwd: state.root,
				// Vitest turns the compile cache off for its children when it measures coverage; a developer's shell does not.
				env: { "NODE_COMPILE_CACHE": undefined, "NODE_DISABLE_COMPILE_CACHE": undefined, "PUBLIC_URL": options.publicUrl, "TMPDIR": state.root },
				extendEnv: true,
			});
			state.runner.child = child;
			yield* child.stderr.pipe(
				Stream.runForEach((line) => Effect.sync(() => state.stderr.push(line))),
				Effect.forkScoped,
			);
			const started = yield* Deferred.make<void>();
			yield* child.stdout.pipe(
				Stream.runForEach((line) => (recordStartup(state.ready, line, entries.length + 2) ? Deferred.succeed(started, undefined) : Effect.void)),
				Effect.forkScoped,
			);
			yield* Deferred.await(started);
		},
		trustedProxy: () => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readFileString(join(state.root, "server.proxy"))),
		viteExits: () =>
			Effect.gen(function* () {
				story.tell("Vite exits with status 7");
				yield* Effect.tryPromise(() => fetch(`${state.ready.get("vite")?.value}/finish`).then((response) => response.text()));
				const child = state.runner.child;
				return child === undefined ? yield* Effect.die(new Error("The development runner has not started")) : yield* child.exitCode;
			}),
	}),
});
