import { Console, Effect } from "effect";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { catalogPins } from "#frameworkCatalog.ts";
import { type Framework, installedFramework } from "#installedFramework.ts";
import { installedMature } from "#installedMature.ts";
import { moveImports } from "#moveImports.ts";
import { typeErrors } from "#typeErrors.ts";
import { appWorkspace } from "#updatePins.ts";

const PLATFORM = "@shivaedev/platform";
const TRUST_DOWNGRADE =
	"Then run pnpm update --depth Infinity, which replaces what the old lockfile pinned, and change a pin of your own to a trusted version";

const conflictMarkers = Effect.fn("CreateApp.conflictMarkers")(function* (target: string) {
	const result = yield* runCommand(
		"git",
		["grep", "--untracked", "--exclude-standard", "-I", "-l", "-z", "-E", "^((<{7}|[|]{7}|>{7})( |$)|={7}$)", "--", "."],
		{ cwd: target },
	);
	if (result.exitCode > 1) {
		return yield* new CreateAppError({ message: `Could not check conflict markers: ${result.stderr.trim()}` });
	}
	return result.stdout.split("\0").filter(Boolean);
});

// A clean merge can put the starter's text on a page that people already use.
const newPlaceholders = Effect.fn("CreateApp.newPlaceholders")(function* (target: string) {
	return (yield* commandOutput(
		"git",
		["diff", "HEAD", "--name-only", "--diff-filter=AM", "--relative", "-G", String.raw`\[Placeholder\]`, "--", "."],
		{
			cwd: target,
		},
	)).trim();
});

const installedPlatform = Effect.fn("CreateApp.installedPlatform")(function* (target: string, { versions }: Framework) {
	return versions.get(PLATFORM) === catalogPins(yield* appWorkspace(target)).get(PLATFORM);
});

const install = Effect.fn("CreateApp.install")(function* (target: string, before: Framework) {
	const args = ["install", "--no-frozen-lockfile"];
	yield* Console.log(`Running pnpm ${args.join(" ")}...`);
	const first = yield* installedMature(target, args);
	const after = yield* installedFramework(target);
	// An install also generates, which fails while the app still speaks to the old packages. Then the new ones are there nevertheless.
	if (first.exitCode !== 0 && !(yield* installedPlatform(target, after))) {
		const output = `${first.stdout}${first.stderr}`.trim();
		const advice = output.includes("ERR_PNPM_TRUST_DOWNGRADE") ? TRUST_DOWNGRADE : "Repair the cause";
		return yield* new CreateAppError({
			message: `pnpm could not install the new packages, so nothing else was tried:\n${output}\n\nUndo the update with git reset --hard. ${advice}, commit, and run the update again.`,
		});
	}
	const { changed, gone } = yield* moveImports(target, before, after);
	const last = first.exitCode !== 0 && changed > 0 ? yield* runCommand("pnpm", args, { cwd: target }) : first;
	return { after, gone, output: last.exitCode === 0 ? "" : `${last.stdout}${last.stderr}` };
});

const appScript = Effect.fn("CreateApp.appScript")(function* (target: string, script: string) {
	yield* Console.log(`Running pnpm ${script}...`);
	const { exitCode, stderr, stdout } = yield* runCommand("pnpm", ["run", "--if-present", script], { cwd: target });
	return exitCode === 0 ? "" : `${stdout}${stderr}`.trim();
});

const appChecks = Effect.fn("CreateApp.appChecks")(function* (target: string, installOutput: string) {
	const skills = yield* appScript(target, "skills:sync");
	const failures = skills === "" ? [] : [`pnpm skills:sync failed:\n${skills}`];
	const types = `${installOutput}\n${yield* appScript(target, "typecheck")}`.trim();
	if (types !== "") {
		return [
			...failures,
			`pnpm typecheck failed:\n${typeErrors(types)}\n\nOnce it passes, run pnpm format and pnpm lint before any test, because new rules often find something after an update, and then pnpm ready. After a failed test run only that file until it passes, and pnpm ready once more at the end.`,
		];
	}
	yield* appScript(target, "format");
	const lint = yield* appScript(target, "lint");
	return lint === "" ? failures : [...failures, `pnpm lint failed:\n${lint}`];
});

export const updateChecks = Effect.fn("CreateApp.updateChecks")(function* (target: string, before: Framework) {
	const { after, gone, output } = yield* install(target, before);
	const markers = yield* conflictMarkers(target);
	const failures = yield* appChecks(target, output);
	if (markers.length > 0) {
		failures.unshift(`Files with conflict markers:\n${markers.join("\n")}`);
	}
	const placeholders = yield* newPlaceholders(target);
	if (placeholders !== "") {
		failures.push(`The starter's placeholder texts changed here. Write your own, or keep what you had:\n${placeholders}`);
	}
	const unresolved = (yield* commandOutput("git", ["diff", "--name-only", "--diff-filter=U", "--", "."], { cwd: target })).trim();
	if (unresolved !== "") {
		failures.push(`Unresolved Git conflicts:\n${unresolved}`);
	}
	return { after, failures, gone };
});
