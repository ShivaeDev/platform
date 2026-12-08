import { basename, dirname, resolve } from "node:path";
import { Effect } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { runStories } from "#test/runStories.ts";

export const rerunStory = Effect.fn("StoryRunner.rerunStory")(function* (report: string) {
	const command = report.slice(report.lastIndexOf("Rerun: ") + "Rerun: ".length);
	const printed = yield* Effect.orDie(commandOutput("/bin/sh", ["-c", `vitest() { printf '%s\\0' "$@"; }\n${command}`]));
	const [run, file, filter, pattern, ...rest] = printed.split("\0").slice(0, -1);
	if (run !== "run" || file === undefined || filter !== "-t" || pattern === undefined || rest.length > 0) {
		return yield* Effect.die(new Error("The rerun command did not pass a file and test filter to vitest."));
	}
	return yield* Effect.promise(() => runStories({ include: basename(file), root: dirname(resolve(file)), testNamePattern: pattern }));
});
