import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import type { ProgramFile } from "#compiler/programFiles.ts";
import { workspacePackages } from "#imports/workspace.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { serviceCatalog } from "#rules/effect/serviceCatalog.ts";
import { serviceFindings } from "#rules/effect/serviceFindings.ts";

export const serviceParameterCheck = Effect.fn("Services.serviceParameterCheck")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	const root = yield* readPackageManifest(inputs.readText, "package.json");
	const names = [...packages.map((owner) => owner.name), ...(root?.name === undefined ? [] : [root.name])];
	return {
		checks: (file: SourceFile) => !/(?:^|\/)test-support\//u.test(file.path),
		findings: (files: readonly ProgramFile[], compiled: PackageProgram) =>
			serviceFindings(
				inputs.root,
				files.map((file) => file.tree),
				compiled,
				serviceCatalog(compiled, names),
			),
	};
});
