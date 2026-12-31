import { join, resolve } from "node:path";
import { Effect, FileSystem } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { requireThat } from "#package-check/io.ts";

// One compiler run reads the files that the packages share once. A run per package reads and checks them again every time.
defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const root = resolve(".");
			const packages = (yield* fs.readDirectory(join(root, "packages"))).map((name) => join(root, "packages", name));
			const projects = yield* Effect.filter(
				packages.map((directory) => join(directory, "tsconfig.build.json")),
				(project) => fs.exists(project),
			);
			yield* Effect.forEach(packages, (directory) => fs.remove(join(directory, "dist"), { force: true, recursive: true }), {
				concurrency: "unbounded",
				discard: true,
			});
			// `pnpm typecheck` checks the same files. Syntax and declaration errors still stop the build.
			yield* run("tsc", ["--build", "--force", "--noCheck", ...projects]);
			yield* run("pnpm", ["--filter", "@shivaedev/create-app", "bundle"]);
		}),
});

const run = Effect.fn("Build.run")(function* (executable: string, args: readonly string[]) {
	const { exitCode } = yield* runCommand(executable, args, { extendEnv: true, inherit: true });
	yield* requireThat(exitCode === 0, `${executable} failed with exit code ${exitCode}.`);
});
