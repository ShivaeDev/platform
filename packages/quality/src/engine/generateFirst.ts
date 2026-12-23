import { Effect, Option, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { SetupFailure } from "#failure.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import { manifestReader } from "#manifestReader.ts";

const SCRIPT = "generate";

// Generated files are not committed, so the project writes them before any rule reads an import of them; a run holding the heavy lock lends it to the generator. An unreadable manifest names no script, and manifests/valid reports it.
export const generateFirst = Effect.fn("Engine.generateFirst")(
	function* (root: string) {
		const { join } = yield* Path.Path;
		const manifest = yield* readPackageManifest(yield* manifestReader(root), join(root, "package.json")).pipe(
			Effect.catchTags({ FilesystemFailure: () => Effect.undefined, ManifestFailure: () => Effect.undefined }),
		);
		if (manifest?.scripts?.[SCRIPT] === undefined) {
			return;
		}
		const held = yield* Effect.serviceOption(HeldLock);
		const env = Option.match(held, { onNone: () => ({}), onSome: (lock) => lock.env });
		const { exitCode: code, stderr, stdout } = yield* runCommand("pnpm", ["run", SCRIPT], { cwd: root, env, extendEnv: true });
		const output = `${stdout}${stderr}`;
		if (code !== 0) {
			return yield* new SetupFailure({
				message: `\`pnpm run ${SCRIPT}\` failed (exit ${code}) before Quality read the sources:\n${output.trimEnd()}`,
			});
		}
	},
	Effect.catchTag("PlatformError", (cause) => new SetupFailure({ cause, message: `cannot run the project's ${SCRIPT} script: ${cause.message}` })),
);
