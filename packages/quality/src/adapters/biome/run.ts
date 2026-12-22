import { createRequire } from "node:module";
import { relative } from "node:path";
import process from "node:process";
import { Effect } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { withExceptionConfig } from "#biome/withExceptionConfig.ts";
import { childStarted } from "#engine/childStarted.ts";
import type { ExceptionDeclaration } from "#exceptions/declaration.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { skillCopies } from "#inventory/skillCopies.ts";
import { toolOwnedFiles } from "#inventory/toolOwnedFiles.ts";
import { walk } from "#inventory/walk.ts";

export interface BiomeRun {
	readonly code: number;
	readonly stderr: string;
	readonly stdout: string;
}

const BIN = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");

export const runBiome = Effect.fn("Biome.runBiome")(function* (
	root: string,
	args: readonly string[],
	exceptions: readonly ExceptionDeclaration[] = [],
	nonEffectFolders: readonly string[] = [],
	liftAdapters = false,
) {
	const paths = yield* walk(root);
	const files = yield* toolOwnedFiles(root, paths);
	const copies = (yield* skillCopies(paths)).paths.map((file) => posix(relative(root, file)));
	const toolOwned: readonly ExceptionDeclaration[] = [
		{
			files: ["**", "!**/pnpm-lock.yaml", ...[...files, ...copies].map((file) => `!${file}`)],
			reason: "pnpm, shadcn and the skills tool own their generated files and copies.",
			rules: ["biome/files/includes"],
		},
	];
	return yield* Effect.scoped(
		withExceptionConfig(
			root,
			paths,
			[...exceptions, ...toolOwned],
			(configArgs) =>
				Effect.gen(function* () {
					const running = yield* startCommand(process.execPath, [BIN, ...args, ...configArgs, "--colors=off"], { cwd: root });
					yield* childStarted();
					const { exitCode, stderr, stdout } = yield* running.result;
					return { code: exitCode, stderr, stdout };
				}),
			nonEffectFolders,
			liftAdapters,
		),
	);
});
