import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export const currentBranch = runCommand("git", ["symbolic-ref", "--quiet", "--short", "HEAD"]).pipe(
	Effect.map((git) => {
		const branch = git.stdout.trim();
		return git.exitCode === 0 && branch !== "" ? branch : undefined;
	}),
	Effect.catchIf(
		(error) => error.reason._tag === "NotFound",
		() => Effect.succeed(undefined),
	),
);
