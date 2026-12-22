import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { planRelease } from "@shivaedev/releases/planner.ts";
import { readWorkspace } from "@shivaedev/releases/workspace.ts";
import { declarationDriftInput } from "#release/declarationDriftInput.ts";
import { readStarterPins } from "#release/starterPins.ts";
import { starterPinsInput } from "#release/starterPinsInput.ts";

export const planPullRequest = Effect.fn("Release.planPullRequest")(function* (root: string) {
	let plan = yield* planRelease(root);
	const fs = yield* FileSystem.FileSystem;
	const workspace = yield* readWorkspace(root);
	const driftInput = yield* declarationDriftInput(root, workspace.packages, plan);
	if (driftInput !== undefined) {
		yield* fs.writeFileString(join(root, ".changeset", driftInput.name), driftInput.text, { flag: "wx" });
		plan = yield* planRelease(root);
	}
	const input = starterPinsInput(plan, yield* readStarterPins(root));
	if (input !== undefined) {
		yield* fs.writeFileString(join(root, ".changeset", input.name), input.text, { flag: "wx" });
		return yield* planRelease(root);
	}
	return plan;
});
