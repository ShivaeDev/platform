import { createServer } from "node:http";
import { dirname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Fiber, FileSystem, Option, Queue, Schema, Stream } from "effect";
import { TestClock } from "effect/testing";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DEVELOPMENT_FILES } from "#test/developmentFiles.ts";
import { emptyProject, writeFiles } from "#test/fixtureProject.ts";

type Runner = Effect.Success<ReturnType<typeof startCommand>>;
const BUILD = fileURLToPath(import.meta.resolve("#cli.ts"));
const READY = "APP_READY=";
const Started = Schema.fromJsonString(
	Schema.Struct({
		client: Schema.String,
		database: Schema.String,
		greeting: Schema.String,
		kind: Schema.Literals(["server", "worker"]),
		label: Schema.String,
		pid: Schema.Number,
		trustedProxy: Schema.String,
	}),
);

function isRunning(pid: number) {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}

function viteAddress(lines: readonly string[]) {
	return lines.join("\n").match(/http:\/\/127\.0\.0\.1:\d+\//u)?.[0];
}

export const developmentApp = storyKit({
	clock: "test",
	*create() {
		const root = yield* emptyProject();
		yield* writeFiles(root, DEVELOPMENT_FILES);
		const runner: { child?: Runner; output?: Fiber.Fiber<unknown, unknown> } = {};
		const started: (typeof Started.Type)[] = [];
		const ready = yield* Queue.unbounded<typeof Started.Type>();
		const printed = yield* Queue.unbounded<string>();
		const lines: string[] = [];
		return { lines, printed, ready, root, runner, started };
	},
	inspect: ({ lines, started }) => ({ lines, started }),
	layer: NodeServices.layer,
	name: "development application",
	stages: [],
	verbs: (state) => {
		const run = Effect.fnUntraced(function* (worker: boolean, env: Readonly<Record<string, string>>) {
			if (worker) {
				yield* writeFiles(state.root, { "src/server/app.ts": "export const hasWorker = true;\n" });
			}
			const child = yield* startCommand(
				process.execPath,
				["--conditions=@shivaedev/source", `--import=${pathToFileURL(join(state.root, "holdRound.ts"))}`, BUILD, "dev"],
				{
					cwd: state.root,
					// Vitest turns the compile cache off for its children when it measures coverage; a developer's shell does not.
					env: { "NODE_COMPILE_CACHE": undefined, "NODE_DISABLE_COMPILE_CACHE": undefined, "TMPDIR": state.root, ...env },
					extendEnv: true,
				},
			);
			state.runner.child = child;
			state.runner.output = yield* Stream.merge(child.stdout, child.stderr).pipe(
				Stream.map(stripVTControlCharacters),
				Stream.runForEach((line) =>
					Effect.gen(function* () {
						if (!line.startsWith(READY)) {
							state.lines.push(line);
							yield* Queue.offer(state.printed, line);
							return;
						}
						const host = yield* Schema.decodeEffect(Started)(line.slice(READY.length));
						state.started.push(host);
						yield* Queue.offer(state.ready, host);
					}),
				),
				Effect.forkScoped,
			);
			return child;
		});
		function printed(words: string) {
			return Effect.asVoid(Effect.repeat(Queue.take(state.printed), { until: (line) => line.includes(words) }));
		}
		const running = Effect.sync(() =>
			state.started
				.filter(({ pid }) => isRunning(pid))
				.map(({ kind }) => kind)
				.toSorted(),
		);
		return {
			callsTheApp: Effect.fn("DevelopmentStory.callsTheApp")(function* () {
				const address = new URL("/api/greeting", viteAddress(state.lines));
				return yield* Effect.promise(() => fetch(address).then((answer) => (answer.ok ? answer.text() : `HTTP ${answer.status}`)));
			}),
			compiledCodeFolders: Effect.fn("DevelopmentStory.compiledCodeFolders")(function* () {
				const fs = yield* FileSystem.FileSystem;
				return yield* Effect.forEach(["server", "worker"], (kind) =>
					Effect.map(
						fs.readFileString(join(state.root, `${kind}.cache`)),
						(folder) => `${kind}: ${folder === "none" ? folder : relative(state.root, dirname(folder))}`,
					),
				);
			}),
			connects: Effect.fn("DevelopmentStory.connects")(function* () {
				const { promise, resolve } = Promise.withResolvers<boolean>();
				const socket = new WebSocket(new URL("/api/live", viteAddress(state.lines)));
				socket.addEventListener("open", () => resolve(true));
				socket.addEventListener("error", () => resolve(false));
				return yield* Effect.promise(() => promise);
			}),
			developerStops: Effect.fn("DevelopmentStory.developerStops")(function* () {
				yield* state.runner.child?.kill("SIGINT") ?? Effect.void;
			}),
			devServerAnswers: Effect.fn("DevelopmentStory.devServerAnswers")(function* () {
				const address = viteAddress(state.lines);
				if (address === undefined) {
					return "Vite printed no address";
				}
				return yield* Effect.promise(() =>
					fetch(address).then(
						() => true,
						() => false,
					),
				);
			}),
			endsAgain: Effect.fn("DevelopmentStory.endsAgain")(function* () {
				return Option.isSome(yield* TestClock.withLive(Effect.timeoutOption(printed("ended with exit code"), "3 seconds")));
			}),
			// The hosts print to the output of the runner, so it ends with the last of them.
			everyHostEnds: Effect.fn("DevelopmentStory.everyHostEnds")(function* () {
				const { output } = state.runner;
				return output !== undefined && Option.isSome(yield* TestClock.withLive(Effect.timeoutOption(Fiber.await(output), "10 seconds")));
			}),
			hostStarts: Effect.fn("DevelopmentStory.hostStarts")(function* () {
				const { client, database, greeting, label } = yield* Queue.take(state.ready);
				return { client, database, greeting, label };
			}),
			opensPage: Effect.fn("DevelopmentStory.opensPage")(function* () {
				yield* printed("Local:");
				const address = viteAddress(state.lines) ?? "";
				yield* Effect.promise(() => fetch(address, { headers: { accept: "text/html" } }));
				const fs = yield* FileSystem.FileSystem;
				return { serverListens: yield* fs.exists(join(state.root, "listening.txt")) };
			}),
			portIsTaken: Effect.fn("DevelopmentStory.portIsTaken")(function* () {
				const taken = yield* loopbackServer(createServer((_request, response) => response.end("<p>Another page")));
				const child = yield* run(true, { "WEB_PORT": new URL(taken).port });
				return yield* child.exitCode;
			}),
			runnerIsKilled: Effect.fn("DevelopmentStory.runnerIsKilled")(function* () {
				yield* state.runner.child?.kill("SIGKILL") ?? Effect.void;
			}),
			runningHosts: () => running,
			saves: (files: Readonly<Record<string, string>>) => writeFiles(state.root, files),
			serverStarts: () => Effect.sync(() => state.started.filter(({ kind }) => kind === "server").length),
			start: Effect.fn("DevelopmentStory.start")(function* ({ publicUrl, worker }: { readonly publicUrl?: string; readonly worker: boolean }) {
				if (publicUrl !== undefined) {
					yield* writeFiles(state.root, { ".env.local": `PUBLIC_URL=${publicUrl}\n` });
				}
				yield* run(worker, {});
			}),
			startsTwice: Effect.fn("DevelopmentStory.startsTwice")(function* () {
				const second = yield* run(false, { "WEB_PORT": new URL(viteAddress(state.lines) ?? "").port });
				return yield* second.exitCode;
			}),
			trustedProxies: () => Effect.sync(() => state.started.map(({ kind, trustedProxy }) => `${kind}: ${trustedProxy}`)),
			untilHostStarts: (wanted: { readonly client: string; readonly database: string }) =>
				Effect.repeat(Queue.take(state.ready), { until: ({ client, database }) => client === wanted.client && database === wanted.database }),
			untilPrinted: printed,
			warnings: () => Effect.sync(() => state.lines.flatMap((line) => line.split(" WARN (")[1]?.replace(/^[^)]*\):\s*/u, "") ?? [])),
		};
	},
});
