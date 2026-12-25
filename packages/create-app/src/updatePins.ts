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
	const updated = raisePins(source, sources.stdout, yield* templateText(current, WORKSPACE));
	if (updated === source) {
		return;
	}
	const fs = yield* FileSystem.FileSystem;
	yield* fs.writeFileString(join(target, WORKSPACE), updated);
	if ((yield* commandOutput("git", ["ls-files", "--unmerged", "--", WORKSPACE], { cwd: target })) === "") {
		yield* commandOutput("git", ["add", "--", WORKSPACE], { cwd: target });
	}
});
