import { Console, Effect } from "effect";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { installedMature } from "#installedMature.ts";

const SHOWN_ERRORS = 30;

const OVERLOAD = "No overload matches this call.";

// While generate refuses a module its types are missing, and hundreds of places that use them fail as well. A broken kit fails in all its tests.
const FOLLOWS = /^\S+\.(?:spec|test)\.tsx?\(|#generated\/|\bunknown\b|\bnever\b|possibly '|implicitly has an 'any'/u;

function shortened(output: string) {
	const errors = output.split(/^(?=\S.*: error TS\d+: )/mu).filter((error) => /^\S.*: error TS\d+: /u.test(error));
	if (errors.length <= SHOWN_ERRORS) {
		return output;
	}
	const causes = errors.filter((error) => !FOLLOWS.test(error.slice(0, error.indexOf("\n"))));
	const shown = (causes.length === 0 ? errors : causes)
		.slice(0, SHOWN_ERRORS)
		.map((error) => error.split("\n").filter((line, index) => index === 0 || line.startsWith("  ")))
		.map(([first = "", ...detail]) => first.replace(OVERLOAD, detail.at(-1)?.trim() ?? OVERLOAD));
	return [...shown, `and ${errors.length - shown.length} more errors, most of which follow from these. Fix these, then run pnpm typecheck.`].join(
		"\n",
	);
}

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

export const updateChecks = Effect.fn("CreateApp.updateChecks")(function* (target: string) {
	const failures: string[] = [];
	for (const args of [
		["install", "--no-frozen-lockfile"],
		["run", "--if-present", "skills:sync"],
		["run", "typecheck"],
	]) {
		yield* Console.log(`Running pnpm ${args.join(" ")}...`);
		const result = yield* args[0] === "install" ? installedMature(target, args) : runCommand("pnpm", args, { cwd: target });
		if (result.exitCode === 0) {
			continue;
		}
		failures.push(`pnpm ${args.join(" ")} failed (exit ${result.exitCode}):\n${shortened(`${result.stdout}${result.stderr}`)}`.trim());
		if (`${result.stdout}${result.stderr}`.includes("ERR_PNPM_TRUST_DOWNGRADE")) {
			failures.push(
				"To re-resolve transitive packages pinned by the old lockfile while keeping trustPolicy enabled, run pnpm update --depth Infinity, then pnpm run typecheck. If a flagged version is pinned exactly in the manifest or catalog, change that pin to a trusted version first.",
			);
		}
	}
	const markers = yield* conflictMarkers(target);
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
	return failures;
});
