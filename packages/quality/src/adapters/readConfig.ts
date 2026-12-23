import { basename, dirname, resolve } from "node:path";
import { Effect, FileSystem } from "effect";
import { importedDefault } from "#adapters/importedDefault.ts";
import { CONFIG_FILE } from "#config/file.ts";
import { SetupFailure } from "#failure.ts";

export const readConfig = Effect.fn("Config.readConfig")(function* (cwd: string, path: string | undefined) {
	const fs = yield* FileSystem.FileSystem;
	const file = resolve(cwd, path ?? CONFIG_FILE);
	const entries = yield* fs
		.readDirectory(dirname(file))
		.pipe(
			Effect.catchTag("PlatformError", (error) =>
				error.reason._tag === "NotFound"
					? Effect.succeed<string[]>([])
					: Effect.fail(new SetupFailure({ cause: error, message: `cannot inspect ${file}: ${error.message}` })),
			),
		);
	const present = entries.includes(basename(file));
	if (!present && path !== undefined) {
		return yield* new SetupFailure({ message: `no config at ${file}. Check the --config path.` });
	}
	const loaded = present ? yield* importedDefault(file) : {};
	if (loaded === undefined) {
		return yield* new SetupFailure({ message: `${file} has no default export. Export defineConfig({ ... }) as the default.` });
	}
	return { file, loaded };
});
