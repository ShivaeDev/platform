import { createServer } from "node:http";
import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Deferred, Effect, FileSystem, Stream } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { starterModules, toolingFiles } from "#quality/test-support/starterModules.ts";

export const appTooling = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "quality-app-tooling-" });
		yield* fs.makeDirectory(join(root, "src"));
		for (const [path, text] of Object.entries(toolingFiles)) {
			yield* fs.writeFileString(join(root, path), text);
		}
		yield* fs.symlink(starterModules, join(root, "node_modules"));
		return { root, url: "" };
	},
	layer: NodeServices.layer,
	name: "application tooling",
	stages: [],
	verbs: (engine, story) => ({
		build: () => {
			story.tell("build the application with its shared Vite config");
			return runCommand(process.execPath, ["--conditions=@shivaedev/source", join(starterModules, "vite/bin/vite.js"), "build"], {
				cwd: engine.root,
			});
		},
		readBuild: () => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readFileString(join(engine.root, "dist/index.html"))),
		request: (path: string) => Effect.tryPromise(() => fetch(new URL(path, engine.url)).then((response) => response.text())),
		runTests: () => {
			story.tell("run the application's DOM stories with the shared test config");
			return runCommand(
				process.execPath,
				["--conditions=@shivaedev/source", join(starterModules, "vitest/vitest.mjs"), "run", "--reporter", "verbose"],
				{
					cwd: engine.root,
				},
			);
		},
		*serve() {
			story.tell("serve the application and its backend");
			yield* loopbackServer(
				createServer((request, response) => {
					const { host } = request.headers;
					response.end(`${request.url} for ${host === new URL(engine.url).host ? "the dev server" : host}`);
				}),
				{ port: 3000 },
			);
			const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", "serve.mjs"], { cwd: engine.root });
			const address = yield* Deferred.make<string>();
			yield* Effect.forkScoped(Stream.runDrain(child.stderr));
			yield* child.stdout.pipe(
				Stream.runForEach((line) => (line.startsWith("VITE_URL=") ? Deferred.succeed(address, line.slice("VITE_URL=".length)) : Effect.void)),
				Effect.forkScoped,
			);
			engine.url = yield* Deferred.await(address).pipe(Effect.timeout("20 seconds"), TestClock.withLive);
		},
		typecheck: () => {
			story.tell("typecheck a React application with the shared app preset");
			return runCommand(join(starterModules, ".bin/tsc"), ["--noEmit"], { cwd: engine.root });
		},
	}),
});
