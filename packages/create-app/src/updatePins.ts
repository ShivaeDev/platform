import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { raisePins } from "#frameworkCatalog.ts";
import { type Template, templateText } from "#template.ts";

const WORKSPACE = "pnpm-workspace.yaml";

export const appWorkspace = Effect.fn("CreateApp.appWorkspace")(function* (target: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(target, WORKSPACE);
	return (yield* fs.exists(path)) ? yield* fs.readFileString(path) : "";
});

// An app from before the starter waited 7 days for a version gets the wait, with the packages that are exempt from it.
function withReleaseAge(workspace: string, starter: string) {
	const lines = starter.match(/^minimumReleaseAge(?:Exclude)?:.*\n/gmu) ?? [];
	const missing = lines.filter((line) => !workspace.includes(`${line.slice(0, line.indexOf(":") + 1)}`));
	return `${missing.join("")}${workspace}`;
}

export const updatePins = Effect.fn("CreateApp.updatePins")(function* (target: string, current: Template) {
	const source = yield* appWorkspace(target);
	const sources = yield* runCommand(
		"git",
		["grep", "--untracked", "--exclude-standard", "-h", "catalog:", "--", "package.json", "**/package.json", WORKSPACE],
		{ cwd: target },
	);
	if (sources.exitCode > 1) {
		return yield* new CreateAppError({ message: `Could not read the references to the catalogs: ${sources.stderr.trim()}` });
	}
	const starter = yield* templateText(current, WORKSPACE);
	const updated = withReleaseAge(raisePins(source, sources.stdout, starter), starter);
	if (updated === source) {
		return;
	}
	const fs = yield* FileSystem.FileSystem;
	yield* fs.writeFileString(join(target, WORKSPACE), updated);
	if ((yield* commandOutput("git", ["ls-files", "--unmerged", "--", WORKSPACE], { cwd: target })) === "") {
		yield* commandOutput("git", ["add", "--", WORKSPACE], { cwd: target });
	}
});
