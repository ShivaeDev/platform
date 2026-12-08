import { Config, Effect, Option } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

// The pnpm on PATH can be older than the version the checkout pins, which pnpm switches to only for the command it runs.
// The generated app pins that same version, so its processes get the pnpm that runs the stories.
export const workspacePnpm = Effect.fn("CreateAppStory.workspacePnpm")(function* () {
	const execpath = yield* Config.option(Config.String("npm_execpath"));
	if (Option.isSome(execpath)) {
		return execpath.value;
	}
	const result = yield* runCommand("which", ["pnpm"]);
	return result.stdout.trim();
});
