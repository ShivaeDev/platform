import { Console, Effect } from "effect";
import { loadConfig } from "#config/load.ts";
import { installedDependencies } from "#engine/installedDependencies.ts";
import { GateFailed } from "#failure.ts";
import { stagedCheck } from "#hooks/stagedCheck.ts";

const COMMIT_AGAIN =
	"help: fix what the output above reports, then commit again; `quality hooks pre-commit` repeats these checks without committing.";

export const preCommitHook = Effect.fn("Hooks.preCommitHook")(function* (cwd: string, path: string | undefined) {
	const config = yield* loadConfig(cwd, path);
	yield* installedDependencies(config.root);
	if (!(yield* stagedCheck(config))) {
		yield* Console.error(`quality: pre-commit failed: the staged files have findings.\n${COMMIT_AGAIN}`);
		return yield* new GateFailed();
	}
});
