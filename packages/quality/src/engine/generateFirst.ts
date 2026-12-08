import { Effect, Option } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { projectScripts } from "#engine/projectScripts.ts";
import { SetupFailure } from "#failure.ts";

const SCRIPT = "generate";

// Generated files are not committed, so the project writes them before any rule reads an import of them; a run holding the heavy lock lends it to the generator. An unreadable manifest names no script, and manifests/valid reports it.
export const generateFirst = Effect.fn("Engine.generateFirst")(
	function* (root: string) {
		const project = yield* projectScripts(root, [SCRIPT]).pipe(
			Effect.catchTags({ FilesystemFailure: () => Effect.undefined, ManifestFailure: () => Effect.undefined }),
		);
		if (project === undefined || project.scripts.length === 0) {
			return;
		}
		const { manager } = project;
		const held = yield* Effect.serviceOption(HeldLock);
		const env = Option.match(held, { onNone: () => ({}), onSome: (lock) => lock.env });
		const { exitCode: code, stderr, stdout } = yield* runCommand(manager, ["run", SCRIPT], { cwd: root, env, extendEnv: true });
		const output = `${stdout}${stderr}`;
		if (code !== 0) {
			return yield* new SetupFailure({
				message: `\`${manager} run ${SCRIPT}\` failed (exit ${code}) before Quality read the sources:\n${output.trimEnd()}`,
			});
		}
	},
	Effect.catchTag("PlatformError", (cause) => new SetupFailure({ cause, message: `cannot run the project's ${SCRIPT} script: ${cause.message}` })),
);
