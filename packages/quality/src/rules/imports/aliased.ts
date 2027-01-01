import { Effect } from "effect";
import { lineOf } from "#compiler/nodes.ts";
import { Compiler } from "#compiler/service.ts";
import { isPackageRootConfig } from "#imports/isTooling.ts";
import { mockSites } from "#imports/mockSites.ts";
import { importSites } from "#imports/sites.ts";
import { importTargets } from "#imports/targets.ts";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import { defineRule } from "#rule.ts";

const RELATIVE = /^\.\.?\//u;

const OWN_ALIAS = 'Import it through a "#…" alias from the "imports" of its package.json, and declare one there if none fits.';

export const importsAliased = defineRule({
	check: Effect.fn("Imports.check")(function* (inputs) {
		const packages = yield* workspacePackages(inputs);
		const compiler = yield* Compiler;
		const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ text }) => /["'`]\.\.?\//u.test(text)));
		const sites = [...trees].flatMap(([{ path }, tree]) =>
			[...importSites(tree), ...mockSites(tree)]
				.filter(({ specifier }) => RELATIVE.test(specifier))
				.map(({ node, specifier }) => ({ from: path, line: lineOf(tree, node), specifier })),
		);
		const targets = yield* importTargets(inputs.root, sites);
		return sites.flatMap(({ from, line, specifier }, index) => {
			const target = targets[index];
			const imported = target?.kind === "file" ? target.path : undefined;
			const home = packageOf(packages, from);
			const owner = imported === undefined ? home : packageOf(packages, imported);
			const directory = home?.directory ?? ".";
			if (imported !== undefined && isPackageRootConfig(directory, from) && isPackageRootConfig(directory, imported)) {
				return [];
			}
			const repair =
				owner === undefined || owner === home
					? OWN_ALIAS
					: `It reaches into the workspace package ${owner.name}; import it by that name, through a path its package.json "exports" lists.`;
			return [{ file: from, line, message: `"${specifier}" is a relative import. ${repair}`, subject: specifier }];
		});
	}),
	description:
		"Import own modules through the package.json `imports` aliases, including same-folder modules; tool configs directly in a package's folder, which no alias reaches, may import each other relatively. Import other packages by their names and exported paths.",
	id: "imports/aliased",
});
