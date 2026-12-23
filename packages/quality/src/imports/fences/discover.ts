import { posix, resolve } from "node:path";
import { Effect } from "effect";
import { importedDefault } from "#adapters/importedDefault.ts";
import { decodeWith, validOrFail } from "#decoded.ts";
import { Declarations } from "#imports/fences/Declarations.ts";
import type { WorkspacePackage } from "#imports/workspace.ts";
import type { RuleInputs } from "#rule.ts";

const BOUNDARY_FILE = "quality.fences.config.ts";

export const discoverFences = Effect.fn("Fences.discoverFences")(function* (inputs: RuleInputs, packages: readonly WorkspacePackage[]) {
	const boundaries = yield* Effect.forEach(
		[".", ...packages.map((owner) => owner.directory)],
		Effect.fnUntraced(function* (directory) {
			const file = posix.join(directory, BOUNDARY_FILE);
			if ((yield* inputs.readText(file)) === undefined) {
				return [];
			}
			return yield* validOrFail(file, decodeWith(Declarations, yield* importedDefault(resolve(inputs.root, file))));
		}),
		{ concurrency: "unbounded" },
	);
	return boundaries.flat();
});
