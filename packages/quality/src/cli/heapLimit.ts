import { Effect } from "effect";
import { parseCommand } from "#cli/args.ts";
import { runSet } from "#cli/runSet.ts";
import type { RunSet } from "#engine/session.ts";

// A full run adds the package walk and the typed halves, which hold more at once than the fast rules.
const LIMITS: Readonly<Record<RunSet, number>> = { fast: 2048, full: 3072 };

// Only commands that run rules need a limit of their own. The pre-commit hook runs Biome alone, so a commit does not wait for a second start.
export const heapLimit = Effect.fn("Cli.heapLimit")(function* (args: readonly string[]) {
	const parsed = parseCommand(args);
	if (parsed._tag === "Usage") {
		return undefined;
	}
	const { command } = parsed;
	switch (command._tag) {
		case "Lint":
			return LIMITS[yield* runSet(command.set)];
		case "BaselinePrune":
		case "BaselineTighten":
		case "BaselineWrite":
		case "Fix":
			return LIMITS.full;
		case "BaselineInstallDriver":
		case "BaselineMerge":
		case "Ci":
		case "Help":
		case "HooksInstall":
		case "HooksPreCommit":
		case "HooksStatus":
		case "HooksUninstall":
		case "Setup":
			return undefined;
	}
});

export function heapLimitReached(megabytes: number): string {
	return `quality: Node aborted the run, as it does when the run reaches its heap limit of ${megabytes} MB. Quality sets ${LIMITS.fast} MB for a fast run and ${LIMITS.full} MB for a full run; raise the limit with NODE_OPTIONS=--max-old-space-size=<megabytes>, which Quality keeps.`;
}
