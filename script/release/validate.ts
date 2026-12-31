import { Effect } from "effect";
import { planDiff, validateDiff } from "@shivaedev/releases/check.ts";
import { checkReleaseCoverage } from "@shivaedev/releases/checkReleaseCoverage.ts";
import { computePlan } from "@shivaedev/releases/planner.ts";
import { readHistory } from "@shivaedev/releases/readHistory.ts";
import { readWorkspace } from "@shivaedev/releases/workspace.ts";
import { driftInput } from "#release/driftInput.ts";
import { starterPinsInput } from "#release/starterPinsInput.ts";

export const validateRelease = Effect.fn("Release.validateRelease")(function* (
	root: string,
	pins: Readonly<Record<string, string>>,
	reference?: string,
) {
	const after = yield* readWorkspace(root);
	let before = yield* readHistory(root, reference);
	yield* computePlan(after.packages, after.changesets, before.packages);
	const initial = yield* planDiff(before, after);
	const versions = new Map(before.packages.map(({ manifest }) => [manifest.name, manifest.version]));
	const raised = after.packages.map(({ manifest }) => manifest).filter(({ name, version }) => (versions.get(name) ?? version) !== version);
	if (raised.length > 0) {
		const drift = yield* driftInput(root, before.packages, initial, new Set(raised.map(({ name }) => name)));
		if (drift !== undefined) {
			before = { ...before, changesets: [...before.changesets, drift] };
		}
	}
	const plan = yield* planDiff(before, after);
	const input = starterPinsInput(plan, pins);
	const releaseBase = input === undefined ? before : { ...before, changesets: [...before.changesets, input] };
	const collected = yield* validateDiff(releaseBase, after);
	yield* checkReleaseCoverage(collected, after.changesets);
	return collected;
});
