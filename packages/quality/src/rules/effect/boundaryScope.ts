import { Effect } from "effect";
import { isPackageRootConfig } from "#imports/isTooling.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { parses } from "#rules/parse.ts";
import { skipsUnsafeFolder } from "#rules/unsafeFindings.ts";

export const boundaryScope = Effect.fn("Boundary.boundaryScope")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	return {
		checks: (file: SourceFile) =>
			parses(file) && !skipsUnsafeFolder(inputs, file.path) && !isPackageRootConfig(packageOf(packages, file.path)?.directory ?? ".", file.path),
		workspace: new Set(packages.map((owner) => owner.name)),
	};
});
