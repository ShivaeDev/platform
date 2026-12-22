import { join } from "node:path";
import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { workspacePackages } from "#imports/workspace.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { serviceCatalog } from "#ts7/rules/effect/serviceCatalog.ts";
import { serviceFindings } from "#ts7/rules/effect/serviceFindings.ts";

export const serviceParameterCheck = Effect.fn("Services.serviceParameterCheck")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	const root = yield* readPackageManifest(inputs.readText, "package.json");
	const names = [...packages.map((owner) => owner.name), ...(root?.name === undefined ? [] : [root.name])];
	return {
		checks: (file: SourceFile) => !/(?:^|\/)test-support\//u.test(file.path),
		nativeFindings: (files: readonly SourceFile[], { checker, program }: PackageProgram) =>
			serviceFindings(
				inputs.root,
				files.flatMap((file) => program.getSourceFile(join(inputs.root, file.path)) ?? []),
				checker,
				serviceCatalog(program, checker, names),
			),
	};
});
