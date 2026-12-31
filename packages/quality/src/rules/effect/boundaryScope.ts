import { Effect } from "effect";
import { inNonEffectFolder } from "#config/nonEffectFolders.ts";
import { isPackageRootConfig } from "#imports/isTooling.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { skipsUnsafeFolder } from "#rules/unsafeFindings.ts";

export const boundaryScope = Effect.fn("Boundary.boundaryScope")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	return {
		checks: (file: SourceFile) =>
			!(
				skipsUnsafeFolder(inputs, file.path)
				|| inNonEffectFolder(file.path, inputs.nonEffectFolders ?? [])
				|| isPackageRootConfig(packageOf(packages, file.path)?.directory ?? ".", file.path)
			),
		workspace: new Set(packages.map((owner) => owner.name)),
	};
});
