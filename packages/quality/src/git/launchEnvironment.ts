import { Config, Effect } from "effect";
import { SetupFailure } from "#failure.ts";
import { run } from "#git/command.ts";

const handed = Config.all({
	gitDir: Config.String("GIT_DIR").pipe(Config.withDefault("")),
	workTree: Config.String("GIT_WORK_TREE").pipe(Config.withDefault("")),
});

// A hook in a linked worktree gets GIT_DIR without GIT_WORK_TREE, and then git takes each call's cwd as the top of the work tree,
// so a call from a source folder would miss the .gitignore files above it. Git starts a hook at the top, so the launch folder is the real one.
export const launchEnvironment = Effect.fn("Git.launchEnvironment")(function* (cwd: string) {
	const { gitDir, workTree } = yield* handed.pipe(
		Effect.mapError((cause) => new SetupFailure({ cause, message: "cannot read GIT_DIR or GIT_WORK_TREE." })),
	);
	if (gitDir === "" || workTree !== "") {
		return {};
	}
	const located = yield* run(cwd, ["rev-parse", "--absolute-git-dir", "--show-toplevel"]);
	const [absolute, top] = located.stdout.split("\n");
	return located.exitCode === 0 && absolute !== undefined && top !== undefined ? { "GIT_DIR": absolute, "GIT_WORK_TREE": top } : {};
});
