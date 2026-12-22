import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { importSites, lineOf } from "#imports/importSites.ts";
import { importTargets } from "#imports/importTargets.ts";
import { isPackageRootConfig } from "#imports/isTooling.ts";
import { mockSites } from "#imports/mockSites.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import type { RuleInputs } from "#rule.ts";

export interface Departure {
	readonly file: string;
	readonly installed: string | undefined;
	readonly line: number;
	readonly specifier: string;
	readonly workspace: string | undefined;
}

const RELATIVE = /^\.\.?(?:\/|$)/u;

const MAY_BE_RELATIVE = /["'`]\.\.?[/"'`]|\\/u;

// The imports that name a module by its relative path instead of an alias or a package.
export const departures = Effect.fn("Imports.departures")(function* (inputs: RuleInputs) {
	const packages = yield* workspacePackages(inputs);
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ text }) => MAY_BE_RELATIVE.test(text)));
	const sites = [...trees].flatMap(([{ path }, tree]) =>
		[...importSites(tree).filter(({ kind }) => kind === "import"), ...mockSites(tree)]
			.filter(({ specifier }) => RELATIVE.test(specifier))
			.map(({ node, specifier }) => ({ from: path, line: lineOf(tree, node), specifier })),
	);
	const targets = yield* importTargets(inputs.root, sites);
	return sites.flatMap(({ from, line, specifier }, index): readonly Departure[] => {
		const target = targets[index];
		const local = target?.kind === "file" ? target.path : undefined;
		const home = packageOf(packages, from);
		const directory = home?.directory ?? ".";
		if (local !== undefined && isPackageRootConfig(directory, from) && isPackageRootConfig(directory, local)) {
			return [];
		}
		const owner = local === undefined ? undefined : packageOf(packages, local);
		const workspace = owner !== undefined && owner !== home ? owner.name : undefined;
		return [{ file: from, installed: target?.kind === "external" ? target.package : undefined, line, specifier, workspace }];
	});
});
