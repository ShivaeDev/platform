import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { catalogReferences, frameworkPins, updateFrameworkPins } from "#frameworkCatalog.ts";
import { type Template, templateText } from "#template.ts";

const WORKSPACE = "pnpm-workspace.yaml";

export const appWorkspace = Effect.fn("CreateApp.appWorkspace")(function* (target: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(target, WORKSPACE);
	return (yield* fs.exists(path)) ? yield* fs.readFileString(path) : "";
});

export const updatePins = Effect.fn("CreateApp.updatePins")(function* (target: string, current: Template) {
	const source = yield* appWorkspace(target);
	const sources = yield* runCommand(
		"git",
		["grep", "--untracked", "--exclude-standard", "-h", "catalog:framework", "--", "package.json", "**/package.json", WORKSPACE],
		{ cwd: target },
	);
	if (sources.exitCode > 1) {
		return yield* new CreateAppError({ message: `Could not read the framework references: ${sources.stderr.trim()}` });
	}
	const versions = frameworkPins(yield* templateText(current, WORKSPACE));
	const updated = updateFrameworkPins(source, catalogReferences(sources.stdout, "framework"), versions);
	if (updated === source) {
		return;
	}
	const fs = yield* FileSystem.FileSystem;
	yield* fs.writeFileString(join(target, WORKSPACE), updated);
	if ((yield* commandOutput("git", ["ls-files", "--unmerged", "--", WORKSPACE], { cwd: target })) === "") {
		yield* commandOutput("git", ["add", "--", WORKSPACE], { cwd: target });
	}
});
