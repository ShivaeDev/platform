import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Effect, FileSystem } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

const packageDirectory = fileURLToPath(new URL("../..", import.meta.url));

function compile(arguments_: readonly string[]) {
	return runCommand(join(packageDirectory, "node_modules", ".bin", "tsc"), arguments_, { cwd: packageDirectory });
}

export const compiler = {
	declarations: Effect.scoped(
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const output = yield* fs.makeTempDirectoryScoped({ prefix: "contract-" });
			const result = yield* compile(["-p", "src/test-support/fixtures/tsconfig.json", "--outDir", output]);
			const declaration = result.exitCode === 0 ? yield* fs.readFileString(join(output, "src/test-support/fixtures/valid.d.ts")) : "";
			return { declaration, result };
		}),
	),
	invalid: Effect.gen(function* () {
		const fs = yield* FileSystem.FileSystem;
		const fixtures = (yield* fs.readDirectory(join(packageDirectory, "src/test-support/fixtures/invalid"))).map((file) => file.replace(/\.ts$/u, ""));
		return yield* compile([
			"--ignoreConfig",
			"--noEmit",
			"--noErrorTruncation",
			"--pretty",
			"false",
			"--strict",
			"--skipLibCheck",
			"--target",
			"ESNext",
			"--module",
			"ESNext",
			"--moduleResolution",
			"Bundler",
			"--allowImportingTsExtensions",
			"--customConditions",
			"@shivaedev/source",
			...fixtures.map((fixture) => `src/test-support/fixtures/invalid/${fixture}.ts`),
		]);
	}),
};
