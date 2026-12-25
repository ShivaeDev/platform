import { Console, Effect, FileSystem, Path } from "effect";
import { SetupFailure, setupFailure } from "#failure.ts";
import { gitOrFail } from "#git/command.ts";
import { type Launch, qualityCommand } from "#hooks/command.ts";
import { globalHooksPath, installForwarding } from "#hooks/forwarding.ts";
import { shellWords } from "#hooks/shellWords.ts";
import { hookShim, isHookShim } from "#hooks/shim.ts";
import { readOptionalText } from "#inventory/filesystem.ts";

const write = Effect.fnUntraced(function* (file: string, text: string) {
	const { dirname } = yield* Path.Path;

	const fs = yield* FileSystem.FileSystem;
	yield* fs.makeDirectory(dirname(file), { recursive: true }).pipe(
		Effect.andThen(fs.writeFileString(file, text)),
		Effect.andThen(fs.chmod(file, 0o755)),
		Effect.mapError((error) => new SetupFailure({ cause: error, message: `cannot write ${file}: ${error.message}` })),
	);
});

const installHook = Effect.fn("Hooks.installHook")(function* (root: string, launcher: readonly string[]) {
	const { dirname, join } = yield* Path.Path;

	// Hooks live in the common git directory, which every worktree of the repository shares.
	const common = (yield* gitOrFail(root, ["rev-parse", "--path-format=absolute", "--git-common-dir"])).trim();
	const file = join(common, "hooks", "pre-commit");
	const command = shellWords([...launcher, "hooks", "pre-commit"]);
	const existing = yield* Effect.mapError(readOptionalText(file), setupFailure);
	if (existing !== undefined && !isHookShim(existing)) {
		return yield* Console.error(
			`quality: kept ${file}: it is not quality's pre-commit hook, so quality does not check commits.\nhelp: call \`${command}\` from that hook, or delete it and run \`quality setup\` again.`,
		);
	}
	yield* write(file, hookShim(launcher));
	const hooks = (yield* globalHooksPath(root)) === "" ? dirname(file) : yield* installForwarding(file).pipe(Effect.mapError(setupFailure));
	yield* gitOrFail(root, ["config", "--local", "core.hooksPath", hooks]);
	yield* Console.log(`quality: each commit runs \`${command}\`, from ${file}.`);
});

export const setup = Effect.fn("Hooks.setup")(function* (cwd: string, launch: Launch) {
	const { basename, dirname, join } = yield* Path.Path;

	const fs = yield* FileSystem.FileSystem;
	if (!(yield* Effect.mapError(fs.exists(join(cwd, ".git")), setupFailure))) {
		return;
	}
	const [root, folder] = yield* Effect.mapError(Effect.all([fs.realPath(cwd), fs.realPath(dirname(launch.script))]), setupFailure);
	const launcher = qualityCommand(root, { options: launch.options, script: join(folder, basename(launch.script)) });
	yield* gitOrFail(root, ["config", "--local", "merge.quality-baseline.driver", `${shellWords([...launcher, "baseline", "merge"])} "%O" "%A" "%B"`]);
	yield* installHook(root, launcher);
});
