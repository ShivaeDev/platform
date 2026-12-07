import { join } from "node:path";
import { Effect } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { readTemplate } from "#generation.ts";

export const historicalTemplate = Effect.fn("CreateApp.historicalTemplate")(function* (directory: string, version: string) {
	const archive = (yield* commandOutput(
		"npm",
		["pack", `@shivaedev/create-app@${version}`, "--ignore-scripts", "--loglevel=error", "--pack-destination", directory],
		{ cwd: directory },
	)).trim();
	yield* commandOutput("tar", ["-xzf", join(directory, archive), "-C", directory], { cwd: directory });
	return yield* readTemplate(join(directory, "package/template.json"));
});
