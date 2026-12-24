import { createRequire } from "node:module";
import process from "node:process";
import { Effect } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import type { BiomeOptions } from "#biome/Options.ts";
import { withExceptionConfig } from "#biome/withExceptionConfig.ts";
import { childStarted } from "#engine/childStarted.ts";
import type { ExceptionDeclaration } from "#exceptions/declaration.ts";
import { ownedPaths } from "#inventory/ownedPaths.ts";
import { walk } from "#inventory/walk.ts";

export interface BiomeRun {
	readonly code: number;
	readonly stderr: string;
	readonly stdout: string;
}

const BIN = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");

export const runBiome = Effect.fn("Biome.runBiome")(function* (root: string, args: readonly string[], options: BiomeOptions = {}) {
	const { copies, tools } = options.owned ?? (yield* ownedPaths(root, yield* walk(root)));
	const toolOwned: readonly ExceptionDeclaration[] = [
		{
			files: ["**", "!**/pnpm-lock.yaml", ...[...tools, ...copies].map((file) => `!${file}`)],
			reason: "pnpm, shadcn and the skills tool own their generated files and copies.",
			rules: ["biome/files/includes"],
		},
	];
	return yield* Effect.scoped(
		withExceptionConfig(root, { ...options, exceptions: [...(options.exceptions ?? []), ...toolOwned] }, (configArgs) =>
			Effect.gen(function* () {
				const running = yield* startCommand(process.execPath, [BIN, ...args, ...configArgs, "--colors=off"], { cwd: root });
				yield* childStarted();
				const { exitCode, stderr, stdout } = yield* running.result;
				return { code: exitCode, stderr, stdout };
			}),
		),
	);
});
