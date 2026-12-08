import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export const command = Effect.fn("ReleaseStory.command")(function* (root: string, args: readonly string[]) {
	return yield* runCommand("pnpm", args, { cwd: root, env: { "CHANGELOG_BASE_REF": "main" }, extendEnv: true });
});
