import { createRequire } from "node:module";
import process from "node:process";
import { Effect } from "effect";
import { CommandFailed } from "@shivaedev/command/CommandFailed.ts";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { linkPackage, type SeedFile, seedTree } from "#testing/adapters/tree.ts";

const BIN = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");

// Biome reports what it could not format on stdout, so the failure carries both streams.
export const formatTree = Effect.fn("QualityTesting.formatTree")(function* (root: string) {
	const result = yield* runCommand(process.execPath, [BIN, "format", "--write", ".", "--colors=off"], { cwd: root });
	if (result.exitCode !== 0) {
		const output = `${result.stdout}${result.stderr}`;
		return yield* new CommandFailed({ command: "biome", exitCode: result.exitCode, message: `Cannot format the fixture: ${output}`, stderr: output });
	}
	return root;
});

export const qualityTree = Effect.fn("QualityTesting.qualityTree")(function* (...groups: ReadonlyArray<readonly SeedFile[]>) {
	const root = seedTree(
		[
			{ content: "node_modules/\n", path: ".gitignore" },
			{ content: '{ "extends": ["@shivaedev/quality/biome/preset.json"] }\n', path: "biome.json" },
		],
		...groups,
	);
	linkPackage(root);
	return yield* formatTree(root);
});
